type Props = {
  activeStep?: number;
};

const steps = [
  "Upload",
  "Analyze",
  "Jobs",
  "Tailor",
  "Preview",
  "Interview",
];

export default function WorkflowSteps({
  activeStep = 4,
}: Props) {
  return (
    <div className="mt-8 rounded-3xl border border-[#D7E3F0] bg-[#F5F8FC] p-6 shadow-xl">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#477DB8]">
        OffernHire Workflow
      </p>

      <div className="mt-5 grid gap-3 md:grid-cols-6">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber === activeStep;
          const isDone = stepNumber < activeStep;

          return (
            <div
              key={step}
              className={`rounded-2xl border p-4 text-center ${
                isActive
                  ? "border-[#477DB8] bg-[#477DB8]/10"
                  : isDone
                    ? "border-green-500/40 bg-green-500/10"
                    : "border-[#D7E3F0] bg-[#F5F8FC]"
              }`}
            >
              <div
                className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full font-black ${
                  isActive
                    ? "bg-[#477DB8] text-white"
                    : isDone
                      ? "bg-green-500 text-white"
                      : "bg-[#EAF3FF] text-[#617187]"
                }`}
              >
                {isDone ? "✓" : stepNumber}
              </div>

              <p
                className={`mt-3 text-sm font-bold ${
                  isActive
                    ? "text-[#35699F]"
                    : isDone
                      ? "text-green-300"
                      : "text-[#617187]"
                }`}
              >
                {step}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}