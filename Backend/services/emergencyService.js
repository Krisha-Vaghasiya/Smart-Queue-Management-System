
const EmergencyCase = require("../models/EmergencyCase");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Department = require("../models/Department");
const Token = require("../models/Token");

const queueService = require("./queueService");
const notificationService = require("./notificationService");

const { generateTokenId } = require("../utils/generateToken");

// Hospital-local calendar date (YYYY-MM-DD).
const hospitalToday = () =>
  new Date().toLocaleDateString("en-CA", {
    timeZone: process.env.HOSPITAL_TIMEZONE || "Asia/Kolkata",
  });

const shape = (doc) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  obj.departmentName = doc.departmentId?.name || obj.departmentName || "";
  return obj;
};

const RANK = {
  critical: 0,
  high: 1,
  moderate: 2,
};

const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Internal counter record stored in the existing EmergencyCase collection.
const COUNTER_ID = "000000000000000000000001";

// Generate unique sequential emergency case numbers.
const caseNumber = async () => {
  let counter = await EmergencyCase.findOne({
    _id: COUNTER_ID,
    isCounter: true,
  });

  // Initialize the counter if it does not exist.
  if (!counter) {
    const result = await EmergencyCase.aggregate([
      {
        $match: {
          isCounter: { $ne: true },
        },
      },
      {
        $project: {
          number: {
            $convert: {
              input: {
                $arrayElemAt: [
                  { $split: ["$caseNumber", "-"] },
                  1,
                ],
              },
              to: "int",
              onError: 0,
              onNull: 0,
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          maxNumber: { $max: "$number" },
        },
      },
    ]);

    const lastNumber = result[0]?.maxNumber || 0;

    try {
      await EmergencyCase.create({
        _id: COUNTER_ID,
        caseNumber: "__EMERGENCY_COUNTER__",
        sequence: lastNumber,
        isCounter: true,
      });
    } catch (error) {
      // Another request may have initialized the counter first.
      if (error.code !== 11000) {
        throw error;
      }
    }
  }

  // Atomically increment the counter.
  counter = await EmergencyCase.findOneAndUpdate(
    {
      _id: COUNTER_ID,
      isCounter: true,
    },
    {
      $inc: { sequence: 1 },
    },
    {
      new: true,
    }
  );

  if (!counter) {
    throw new Error("Unable to generate emergency case number.");
  }

  return `EMG-${String(counter.sequence).padStart(3, "0")}`;
};

// Register a new emergency case.
const register = async (payload, actor, io) => {
  const {
    patientId,
    patientName,
    departmentId,
    emergencyReason,
  } = payload;

  if (
    (!patientId && !patientName?.trim()) ||
    !departmentId ||
    !emergencyReason?.trim()
  ) {
    throw httpError(
      400,
      "Patient name, department and emergency reason are required."
    );
  }

  const department = await Department.findById(departmentId);

  if (!department) {
    throw httpError(404, "Department not found.");
  }

  let patient;

  if (patientId) {
    patient = await Patient.findById(patientId);

    if (!patient) {
      throw httpError(404, "Patient not found.");
    }
  } else {
    patient = await Patient.create({
      fullName: patientName.trim(),
      age:
        Number(payload.age ?? payload.patientAge) > 0
          ? Number(payload.age ?? payload.patientAge)
          : undefined,
      phone: payload.phone || payload.patientPhone || undefined,
      bloodGroup: payload.bloodGroup || undefined,
    });
  }

  const created = await EmergencyCase.create({
    caseNumber: await caseNumber(),
    patientId: patient._id,
    patientUserId: patient.userId || undefined,
    patientName: patient.fullName,
    patientAge: patient.age,
    patientPhone: patient.phone,
    bloodGroup: patient.bloodGroup,
    departmentId: department._id,
    emergencyReason: emergencyReason.trim(),
    reportedBy: actor?.name || actor?.email || "Receptionist",
    status: "awaiting_assessment",
    clinicalPriority: "unassigned",
  });

  // Notify all doctors belonging to the selected department.
  if (io) {
    const doctors = await Doctor.find({
      departmentId: department._id,
    }).select("_id");

    const alertPayload = {
      caseId: String(created._id),
      caseNumber: created.caseNumber,
      patientName: created.patientName,
      clinicalPriority: "unassigned",
      emergencyReason: created.emergencyReason,
      message: "A new emergency case has been registered in your department.",
      createdAt: created.createdAt,
    };

    doctors.forEach((doctor) => {
      io.to(`doctor:${doctor._id}`).emit(
        "emergency:registered",
        alertPayload
      );
    });
  }

  return {
    ...created.toObject(),
    departmentName: department.name,
  };
};

// Assess an emergency case and generate its emergency token.
const assess = async (id, payload, actor, io) => {
  let emergency = await EmergencyCase.findById(id);

  if (!emergency) {
    throw httpError(404, "Emergency case not found.");
  }

  if (emergency.tokenId || emergency.status !== "awaiting_assessment") {
    throw httpError(409, "This emergency case has already been assessed.");
  }

  const { clinicalPriority, clinicalNotes, nextStatus } = payload;

  if (!["critical", "high", "moderate"].includes(clinicalPriority)) {
    throw httpError(400, "Select a valid clinical priority.");
  }

  let doctor = null;

  // A doctor must assess using their own doctor profile.
  if (actor?.role === "doctor") {
    doctor = await Doctor.findOne({ user: actor._id });

    if (!doctor) {
      throw httpError(404, "Doctor profile not found.");
    }

    if (
      payload.doctorId &&
      String(payload.doctorId) !== String(doctor._id)
    ) {
      throw httpError(
        403,
        "You can only assess cases using your own profile."
      );
    }
  } else if (payload.doctorId) {
    doctor = await Doctor.findById(payload.doctorId);
  }

  if (!doctor) {
    throw httpError(404, "Doctor not found.");
  }

  if (String(doctor.departmentId) !== String(emergency.departmentId)) {
    throw httpError(400, "Doctor does not belong to this department.");
  }

  const department = await Department.findById(emergency.departmentId);

  // Atomically claim the case so only one doctor can assess it.
  const claimedEmergency = await EmergencyCase.findOneAndUpdate(
    {
      _id: id,
      status: "awaiting_assessment",
      tokenId: "",
    },
    {
      $set: {
        status: "under_assessment",
      },
    },
    {
      new: true,
    }
  );

  if (!claimedEmergency) {
    throw httpError(
      409,
      "This emergency case has already been assessed or is being assessed."
    );
  }

  emergency = claimedEmergency;

  emergency.clinicalPriority = clinicalPriority;
  emergency.clinicalNotes = clinicalNotes || "";
  emergency.assignedDoctorId = doctor._id;
  emergency.assignedDoctorName = doctor.name;
  emergency.assessedBy = actor?.email || String(actor?._id || "");
  emergency.assessedAt = new Date();

  emergency.status = ["under_assessment", "under_treatment"].includes(
    nextStatus
  )
    ? nextStatus
    : "under_assessment";

  const token = await Token.create({
    tokenId: await generateTokenId(department?.name),
    patientId: emergency.patientId,
    doctorId: doctor._id,
    departmentId: emergency.departmentId,
    appointmentDate: hospitalToday(),
    symptoms: emergency.emergencyReason,
    priority: "emergency",
    clinicalPriority,
    priorityRank: RANK[clinicalPriority],
    emergencyCaseId: emergency._id,
    status: "waiting",
    isWalkIn: true,
    arrivalAt: new Date(),
    arrivalStatus: "on_time",
    priorityPreserved: true,
    checkedInBy: "Clinical assessment",
  });

  emergency.tokenId = token.tokenId;

  await emergency.save();

  const queue = await queueService.recalculate(
    doctor._id,
    token.appointmentDate,
    {
      reason: "emergency",
      triggeringTokenId: token.tokenId,
    }
  );

  const mine = queue.find(
    (entry) => String(entry.id) === String(token._id)
  );

  if (mine) {
    emergency.queuePosition = mine.queuePosition;
    emergency.estimatedWaitingTime = mine.estimatedWaitingTime;
    await emergency.save();
  }

  await notificationService.notifySafe(emergency.patientUserId, {
    tokenId: token.tokenId,
    title: "Emergency token generated",
    message: `Emergency token ${token.tokenId} has been issued by ${doctor.name}.`,
    type: "emergency",
  });

  // Notify the assigned doctor's dashboard.
  if (io) {
    io.to(`doctor:${doctor._id}`).emit("emergency:assigned", {
      caseId: String(emergency._id),
      caseNumber: emergency.caseNumber,
      tokenId: token.tokenId,
      patientName: emergency.patientName,
      clinicalPriority: emergency.clinicalPriority,
      emergencyReason: emergency.emergencyReason,
      queuePosition: emergency.queuePosition,
      message: "A new emergency case has been assigned to you.",
      createdAt: new Date(),
    });
  }

  return {
    ...emergency.toObject(),
    departmentName: department?.name || "",
  };
};

const CLOSED = ["completed", "cancelled", "transferred"];

// Update emergency case status.
const update = async (id, payload, actor) => {
  const emergency = await EmergencyCase.findById(id);

  if (!emergency) {
    throw httpError(404, "Emergency case not found.");
  }

  // Doctors can update only emergency cases assigned to them.
  if (actor?.role === "doctor") {
    const doctor = await Doctor.findOne({ user: actor._id }).select("_id");

    if (!doctor) {
      throw httpError(404, "Doctor profile not found.");
    }

    if (
      !emergency.assignedDoctorId ||
      String(emergency.assignedDoctorId) !== String(doctor._id)
    ) {
      throw httpError(
        403,
        "You can only update emergency cases assigned to you."
      );
    }
  }

  if (CLOSED.includes(emergency.status)) {
    throw httpError(
      409,
      `A ${emergency.status} case can no longer be changed.`
    );
  }

  const allowedStatuses = [
    "under_assessment",
    "under_treatment",
    "completed",
    "cancelled",
  ];

  if (!allowedStatuses.includes(payload.status)) {
    throw httpError(400, "Invalid emergency status.");
  }

  emergency.status = payload.status;

  if (payload.clinicalNotes !== undefined) {
    emergency.clinicalNotes = payload.clinicalNotes;
  }

  const closing = ["completed", "cancelled"].includes(payload.status);

  if (closing) {
    emergency.closedAt = new Date();
  }

  await emergency.save();

  if (emergency.tokenId && closing) {
    const now = new Date();

    const token = await Token.findOneAndUpdate(
      { tokenId: emergency.tokenId },
      payload.status === "completed"
        ? { status: "completed", completedAt: now }
        : { status: "cancelled", cancelledAt: now },
      { new: true }
    );

    if (token) {
      await queueService.recalculate(
        token.doctorId,
        token.appointmentDate
      );
    }
  }

  return emergency;
};

// Get emergency cases for the dashboard.
const board = async (actor) => {
  const filter = {
    status: { $nin: CLOSED },
    isCounter: { $ne: true },
  };

  // Doctors only see emergencies of their own department.
  if (actor?.role === "doctor") {
    const me = await Doctor.findOne({ user: actor._id }).select(
      "departmentId"
    );

    if (!me) {
      return { cases: [], total: 0, stats: {} };
    }

    filter.departmentId = me.departmentId;
  }

  const found = await EmergencyCase.find(filter)
    .populate("patientId", "fullName age phone")
    .populate("departmentId", "name")
    .populate("assignedDoctorId", "name")
    .sort({ createdAt: -1 });

  const cases = found.map(shape);
  const count = (fn) => cases.filter(fn).length;

  return {
    cases,
    total: cases.length,
    stats: {
      total: cases.length,
      awaitingAssessment: count(
        (c) => c.status === "awaiting_assessment"
      ),
      underAssessment: count(
        (c) => c.status === "under_assessment"
      ),
      underTreatment: count(
        (c) => c.status === "under_treatment"
      ),
      critical: count(
        (c) => c.clinicalPriority === "critical"
      ),
    },
  };
};

module.exports = {
  register,
  assess,
  update,
  board,
  RANK,
};
