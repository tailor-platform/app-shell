import { Badge, Button, Stepper, Text, useStepper } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Stepper
      aria-label="New purchase order"
      steps={[
        { id: "supplier", label: "Supplier" },
        { id: "delivery", label: "Delivery" },
        { id: "approval", label: "Approval" },
        { id: "review", label: "Review" },
      ]}
      progress={{ state: "started", passedSteps: ["complete"] }}
    />
  );
}

export function WizardNavigation() {
  const flow = useStepper({
    steps: [
      { id: "supplier", label: "Supplier" },
      { id: "delivery", label: "Delivery" },
      { id: "approval", label: "Approval" },
      { id: "review", label: "Review" },
    ],
    initialStepId: "delivery",
  });

  return (
    <div className="flex flex-col gap-6">
      <Stepper
        aria-label="New purchase order"
        steps={flow.steps}
        progress={flow.progress}
        onStepClick={flow.moveStep}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={!flow.hasPrevious} onClick={flow.back}>
          Back
        </Button>
        <Button variant="ghost" disabled={!flow.hasNext} onClick={flow.skip}>
          Skip
        </Button>
        <Button disabled={!flow.hasNext} onClick={flow.next}>
          {flow.currentStepId === "review" || !flow.hasNext ? "Finish" : "Next"}
        </Button>
      </div>
    </div>
  );
}

export function StageProgress() {
  return (
    <Stepper
      aria-label="Quality gates"
      steps={[
        { id: "qg1", label: "QG1", description: "Done 11 Aug" },
        {
          id: "qg2",
          label: "QG2",
          description: (
            <span className="flex flex-col">
              <span>Plan 2 Sep</span>
              <span>Done 6 Sep</span>
              <span className="text-danger-text">4 days late</span>
            </span>
          ),
        },
        { id: "qg3", label: "QG3", description: "Skipped 2 Oct" },
        {
          id: "qg4",
          label: "QG4",
          render: ({ label, status }) => (
            <span className="flex flex-col gap-1">
              <span className="flex items-center gap-2">
                <Text.span>{label}</Text.span>
                {status === "current" && <Badge variant="outline-info">Next</Badge>}
              </span>
              <Text.span variant="body-sm" className="text-muted-foreground">
                Plan 18 Nov
              </Text.span>
            </span>
          ),
        },
        { id: "qg5", label: "QG5", description: "Plan 9 Dec" },
      ]}
      progress={{ state: "started", passedSteps: ["complete", "complete", "skipped"] }}
    />
  );
}

export function NarrowContainers() {
  const steps = [
    { id: "draft", label: "Draft" },
    { id: "review", label: "Review" },
    { id: "finance", label: "Finance", description: "Waiting for approval" },
    { id: "issue", label: "Issue" },
  ];
  const progress = { state: "started", passedSteps: ["complete", "complete"] } as const;

  return (
    <div className="space-y-4">
      <div
        className="max-w-full overflow-x-auto"
        role="region"
        aria-label="Wide example"
        tabIndex={0}
      >
        <div className="w-[440px] space-y-3 rounded-md border border-border p-3">
          <Text.p variant="body-sm">Wide panel (440 px)</Text.p>
          <Stepper aria-label="Approval in wide panel" steps={steps} progress={progress} />
        </div>
      </div>
      <div className="w-[320px] max-w-full space-y-3 rounded-md border border-border p-3">
        <Text.p variant="body-sm">Narrow panel (up to 320 px)</Text.p>
        <Stepper aria-label="Approval in narrow panel" steps={steps} progress={progress} />
      </div>
    </div>
  );
}
