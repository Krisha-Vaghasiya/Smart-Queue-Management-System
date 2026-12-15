
const steps = [
  {
    title: "Register or log in",
    text: "Create a patient account with your name, email and password.",
  },
  {
    title: "Select a department",
    text: "Choose the hospital department you need, such as Cardiology or Orthopaedics.",
  },
  {
    title: "Pick doctor and slot",
    text: "See which doctors are available and choose a free appointment slot.",
  },
  {
    title: "Generate your token",
    text: "Receive a unique token number with the date, time and doctor details.",
  },
  {
    title: "Track your queue",
    text: "Watch your live position, queue progress and estimated waiting time.",
  },
  {
    title: "Visit when it is your turn",
    text: "Come to the department as your token approaches the front of the queue.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl px-5 py-16 md:py-20"
    >
      {/* Section Heading */}
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
          How it works
        </p>

        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">
          Six steps from home to consultation
        </h2>

        <p className="mt-4 text-[15px] leading-relaxed text-gray-600">
          The same flow applies whether a patient books from home or the
          reception desk generates a walk-in token.
        </p>
      </div>

      {/* Six Steps */}
      <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((step, index) => (
          <div
            key={step.title}
            className="group bg-white p-6 transition-colors hover:bg-blue-50"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl font-extrabold text-blue-200 transition-colors group-hover:text-blue-600">
                {String(index + 1).padStart(2, "0")}
              </span>

              <h3 className="text-sm font-bold text-gray-900">
                {step.title}
              </h3>
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-gray-600">
              {step.text}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
