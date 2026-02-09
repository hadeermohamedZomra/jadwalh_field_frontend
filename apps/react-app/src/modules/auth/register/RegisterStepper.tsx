interface RegisterStepperProps {
  currentStep: number
}

const STEPS = 7

export function RegisterStepper({ currentStep }: RegisterStepperProps) {
  return (
    <div className="flex items-center gap-1 mb-2" aria-label="Progress">
      {Array.from({ length: STEPS }, (_, i) => i + 1).map((step) => (
        <div
          key={step}
          className={`h-1 flex-1 rounded-full ${
            step <= currentStep ? 'bg-[#060606]' : 'bg-gray-200'
          }`}
          aria-current={step === currentStep ? 'step' : undefined}
        />
      ))}
    </div>
  )
}
