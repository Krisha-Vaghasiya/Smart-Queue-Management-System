
import { useState } from "react";
import { Mail, MapPin, CheckCircle2 } from "lucide-react";

const empty = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

export default function ContactSection() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const validate = () => {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = "Enter a valid email address";
    }

    if (!form.subject.trim()) {
      newErrors.subject = "Subject is required";
    }

    if (form.message.trim().length < 10) {
      newErrors.message = "Please write at least 10 characters";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validate()) return;

    // Backend integration will be added later.
    setSent(true);
    setForm(empty);
    setErrors({});
  };

  return (
    <section id="contact" className="border-t border-gray-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-5 md:py-20">

        <div className="md:col-span-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
            Contact us
          </p>

          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900">
            Questions about QTrack?
          </h2>

          <p className="mt-4 text-[15px] leading-relaxed text-gray-500">
            Send us a message about bringing QTrack to your hospital, a problem
            with a token, or anything else. Our team reads every enquiry.
          </p>

          <div className="mt-8 space-y-4">

            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Mail className="h-4 w-4" />
              </span>

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Write to us
                </p>
                <p className="text-[13px] text-gray-500">
                  Use the form and we will respond by email.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <MapPin className="h-4 w-4" />
              </span>

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Hospital help desk
                </p>
                <p className="text-[13px] text-gray-500">
                  Reception can also raise a request on your behalf.
                </p>
              </div>
            </div>

          </div>
        </div>

        <div className="md:col-span-3">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:p-7"
          >

            {sent && (
              <div className="mb-5 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                Form validated. Backend submission will be connected soon.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">

              <div>
                <label htmlFor="c-name" className="text-sm font-medium text-gray-700">
                  Name
                </label>

                <input
                  id="c-name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                {errors.name && (
                  <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="c-email" className="text-sm font-medium text-gray-700">
                  Email
                </label>

                <input
                  id="c-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                )}
              </div>

            </div>

            <div className="mt-4">
              <label htmlFor="c-subject" className="text-sm font-medium text-gray-700">
                Subject
              </label>

              <input
                id="c-subject"
                name="subject"
                value={form.subject}
                onChange={handleChange}
                placeholder="What is this about?"
                className="mt-1.5 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              {errors.subject && (
                <p className="mt-1 text-xs text-red-600">{errors.subject}</p>
              )}
            </div>

            <div className="mt-4">
              <label htmlFor="c-message" className="text-sm font-medium text-gray-700">
                Message
              </label>

              <textarea
                id="c-message"
                name="message"
                rows={5}
                value={form.message}
                onChange={handleChange}
                placeholder="Tell us how we can help"
                className="mt-1.5 w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              {errors.message && (
                <p className="mt-1 text-xs text-red-600">{errors.message}</p>
              )}
            </div>

            <button
              type="submit"
              className="mt-5 h-11 w-full rounded-lg bg-blue-600 px-7 font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
            >
              Send message
            </button>

          </form>
        </div>

      </div>
    </section>
  );
}
