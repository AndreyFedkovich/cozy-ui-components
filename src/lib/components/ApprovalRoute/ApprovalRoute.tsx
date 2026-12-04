import cn from "classnames";
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "../Button/Button";
import { DialogSelect, type DialogSelectLoadOptionsParams } from "../DialogSelect/DialogSelect";
import { CheckIcon, CrossIcon, WarnIcon } from "../../icons";
import { useCozyUILocale } from "../../locale";
import type { CustomOption } from "../Select/Select";
import css from "./ApprovalRoute.module.scss";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type Approver = {
  id: string;
  fullName: string;
  status?: ApprovalStatus;
  actedAt?: string;
  rejectReason?: string;
};

export type ApprovalStage = {
  id: string;
  name: string;
  approvers: Approver[];
  /** When `false`, hide remove control even if editable. Default: allowed. */
  removable?: boolean;
  /** When `false`, hide add-approver control. Default: allowed. */
  canAddApprover?: boolean;
};

export type ApprovalLevel = {
  id: string;
  name: string;
  status: "completed" | "current" | "pending";
  stages: ApprovalStage[];
  /** When `false`, hide remove control even if editable. Default: allowed. */
  removable?: boolean;
  /** When `false`, hide add-stage controls. Default: allowed. */
  canAddStage?: boolean;
};

export type ApprovalRouteLabels = {
  addStage?: string;
  addLevel?: string;
  removeLevel?: string;
  removeStage?: string;
  removeApprover?: string;
  addApproverTitle?: string;
  addApproverSearchPlaceholder?: string;
  emptyApprover?: string;
  rejectReasonPrefix?: string;
  newLevelTitle?: string;
  newLevelPlaceholder?: string;
  newStageTitle?: string;
  newStagePlaceholder?: string;
  cancel?: string;
  submitAdd?: string;
};

type LoadOptionsResult = { options: CustomOption<unknown, string>[]; total?: number };

export interface ApprovalRouteProps {
  levels: ApprovalLevel[];
  editable?: boolean;
  title?: string;
  eyebrow?: string;
  className?: string;
  /** Partial label overrides (wins over locale messages). */
  labels?: ApprovalRouteLabels;
  loadApprovers?: (params: DialogSelectLoadOptionsParams) => Promise<LoadOptionsResult>;
  onAddLevel?: (name: string) => void;
  onRemoveLevel?: (levelId: string) => void;
  onAddStage?: (levelId: string, name: string) => void;
  onRemoveStage?: (levelId: string, stageId: string) => void;
  onAddApprover?: (
    levelId: string,
    stageId: string,
    person: CustomOption<unknown, string>,
  ) => void;
  onRemoveApprover?: (levelId: string, stageId: string, approverId: string) => void;
}

const PlusIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={className} aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

function canShowControl(
  editable: boolean,
  flag: boolean | undefined,
  hasCallback: boolean,
) {
  return editable && flag !== false && hasCallback;
}

function NameDialog({
  open,
  title,
  placeholder,
  cancelLabel,
  submitLabel,
  onSubmit,
  onClose,
}: {
  open: boolean;
  title: string;
  placeholder: string;
  cancelLabel: string;
  submitLabel: string;
  onSubmit: (name: string) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState("");

  React.useEffect(() => {
    if (!open) setValue("");
  }, [open]);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className={css.dialogContent}>
          <input
            autoFocus
            className={css.dialogInput}
            placeholder={placeholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              if (e.key === "Escape") onClose();
            }}
          />
          <div className={css.dialogActions}>
            <Button variant="secondary" onClick={onClose}>
              {cancelLabel}
            </Button>
            <Button variant="primary" onClick={submit} disabled={!value.trim()}>
              {submitLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export const ApprovalRoute: React.FC<ApprovalRouteProps> = ({
  levels,
  editable = false,
  title,
  eyebrow,
  className,
  labels,
  loadApprovers,
  onAddLevel,
  onRemoveLevel,
  onAddStage,
  onRemoveStage,
  onAddApprover,
  onRemoveApprover,
}) => {
  const { messages } = useCozyUILocale();
  const m = messages.approvalRoute;
  const t = {
    title: title ?? m.title,
    eyebrow: eyebrow ?? m.eyebrow,
    addStage: labels?.addStage ?? m.addStage,
    addLevel: labels?.addLevel ?? m.addLevel,
    removeLevel: labels?.removeLevel ?? m.removeLevel,
    removeStage: labels?.removeStage ?? m.removeStage,
    removeApprover: labels?.removeApprover ?? m.removeApprover,
    addApproverTitle: labels?.addApproverTitle ?? m.addApproverTitle,
    addApproverSearchPlaceholder:
      labels?.addApproverSearchPlaceholder ?? m.addApproverSearchPlaceholder,
    emptyApprover: labels?.emptyApprover ?? m.emptyApprover,
    rejectReasonPrefix: labels?.rejectReasonPrefix ?? m.rejectReasonPrefix,
    newLevelTitle: labels?.newLevelTitle ?? m.newLevelTitle,
    newLevelPlaceholder: labels?.newLevelPlaceholder ?? m.newLevelPlaceholder,
    newStageTitle: labels?.newStageTitle ?? m.newStageTitle,
    newStagePlaceholder: labels?.newStagePlaceholder ?? m.newStagePlaceholder,
    cancel: labels?.cancel ?? m.cancel,
    submitAdd: labels?.submitAdd ?? m.submitAdd,
  };

  const [addLevelOpen, setAddLevelOpen] = useState(false);
  const [addStageFor, setAddStageFor] = useState<string | null>(null);

  const showAddLevel = editable && !!onAddLevel;

  return (
    <div className={cn(css.root, className)}>
      <div className={css.header}>
        <div className={css.headerText}>
          <span className={css.eyebrow}>{t.eyebrow}</span>
          <span className={css.title}>{t.title}</span>
        </div>
      </div>

      <div className={css.timeline}>
        {levels.map((level, index) => {
          const next = levels[index + 1];
          const railClass = cn(css.railLine, {
            [css.railLine_completed]: level.status === "completed" && next?.status === "completed",
            [css.railLine_toCurrent]:
              level.status === "completed" && next?.status === "current",
          });

          const showAddStage = canShowControl(editable, level.canAddStage, !!onAddStage);
          const showRemoveLevel = canShowControl(editable, level.removable, !!onRemoveLevel);

          return (
            <div key={level.id} className={css.level}>
              <div className={css.rail}>
                {index < levels.length - 1 && <span className={railClass} />}
                <span
                  className={cn(css.marker, {
                    [css.marker_completed]: level.status === "completed",
                    [css.marker_current]: level.status === "current",
                  })}
                >
                  {level.status === "completed" && <CheckIcon />}
                </span>
              </div>

              <div className={css.body}>
                <div className={css.levelHeader}>
                  <span
                    className={cn(css.levelName, {
                      [css.levelName_current]: level.status === "current",
                      [css.levelName_completed]: level.status === "completed",
                    })}
                  >
                    {level.name}
                  </span>
                  {showAddStage && (
                    <button
                      type="button"
                      className={css.iconButton}
                      onClick={() => setAddStageFor(level.id)}
                      aria-label={t.addStage}
                      title={t.addStage}
                    >
                      <PlusIcon />
                    </button>
                  )}
                  {showRemoveLevel && (
                    <button
                      type="button"
                      className={cn(css.iconButton, css.iconButton_danger)}
                      onClick={() => onRemoveLevel?.(level.id)}
                      aria-label={t.removeLevel}
                      title={t.removeLevel}
                    >
                      <CrossIcon />
                    </button>
                  )}
                </div>

                {level.stages.length > 0 && (
                  <div className={css.stages}>
                    {level.stages.map((stage) => {
                      const showAddApprover = canShowControl(
                        editable,
                        stage.canAddApprover,
                        !!loadApprovers,
                      );
                      const showRemoveStage = canShowControl(
                        editable,
                        stage.removable,
                        !!onRemoveStage,
                      );
                      const showRemoveApprover = editable && !!onRemoveApprover;

                      return (
                        <div
                          key={stage.id}
                          className={cn(css.stage, {
                            [css.stage_current]: level.status === "current",
                          })}
                        >
                          <div className={css.stageHeader}>
                            <span className={css.stageName}>{stage.name}</span>
                            <div className={css.stageActions}>
                              {showAddApprover && (
                                <DialogSelect<unknown, string>
                                  value={null}
                                  placeholder=""
                                  title={t.addApproverTitle}
                                  searchPlaceholder={t.addApproverSearchPlaceholder}
                                  loadOptions={loadApprovers!}
                                  excludeIds={stage.approvers.map((a) => a.id)}
                                  onChange={(person) =>
                                    onAddApprover?.(level.id, stage.id, person)
                                  }
                                  className={css.approverPickerWrap}
                                  inputClassName={css.approverPickerInput}
                                  selectedOptionRender={() => <PlusIcon />}
                                />
                              )}
                              {showRemoveStage && (
                                <button
                                  type="button"
                                  className={cn(css.iconButton, css.iconButton_danger)}
                                  onClick={() => onRemoveStage?.(level.id, stage.id)}
                                  aria-label={t.removeStage}
                                  title={t.removeStage}
                                >
                                  <CrossIcon />
                                </button>
                              )}
                            </div>
                          </div>

                          {stage.approvers.length === 0 ? (
                            <span className={css.empty}>
                              <WarnIcon />
                              {t.emptyApprover}
                            </span>
                          ) : (
                            <div className={css.approvers}>
                              {stage.approvers.map((a) => {
                                const status = a.status ?? "pending";
                                return (
                                  <div key={a.id} className={css.approver}>
                                    <div className={css.approverMain}>
                                      <span
                                        className={cn(css.approverName, {
                                          [css.approverName_pending]: status === "pending",
                                          [css.approverName_approved]: status === "approved",
                                          [css.approverName_rejected]: status === "rejected",
                                        })}
                                      >
                                        {a.fullName}
                                      </span>
                                      {a.actedAt && status !== "pending" && (
                                        <span className={css.approverDate}>{a.actedAt}</span>
                                      )}
                                      {status === "rejected" && a.rejectReason && (
                                        <span className={css.rejectReason}>
                                          {t.rejectReasonPrefix} {a.rejectReason}
                                        </span>
                                      )}
                                    </div>
                                    {showRemoveApprover && (
                                      <button
                                        type="button"
                                        className={cn(css.iconButton, css.iconButton_danger)}
                                        onClick={() =>
                                          onRemoveApprover?.(level.id, stage.id, a.id)
                                        }
                                        aria-label={t.removeApprover}
                                        title={t.removeApprover}
                                      >
                                        <CrossIcon />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {showAddStage && (
                  <button
                    type="button"
                    className={css.addStage}
                    onClick={() => setAddStageFor(level.id)}
                  >
                    <PlusIcon /> {t.addStage}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {showAddLevel && (
          <div className={css.level}>
            <div className={css.rail}>
              <span className={cn(css.marker)} aria-hidden />
            </div>
            <div className={css.body}>
              <button
                type="button"
                className={cn(css.addStage, css.addLevel)}
                onClick={() => setAddLevelOpen(true)}
              >
                <PlusIcon /> {t.addLevel}
              </button>
            </div>
          </div>
        )}
      </div>

      <NameDialog
        open={addLevelOpen}
        title={t.newLevelTitle}
        placeholder={t.newLevelPlaceholder}
        cancelLabel={t.cancel}
        submitLabel={t.submitAdd}
        onClose={() => setAddLevelOpen(false)}
        onSubmit={(name) => onAddLevel?.(name)}
      />

      <NameDialog
        open={addStageFor !== null}
        title={t.newStageTitle}
        placeholder={t.newStagePlaceholder}
        cancelLabel={t.cancel}
        submitLabel={t.submitAdd}
        onClose={() => setAddStageFor(null)}
        onSubmit={(name) => addStageFor && onAddStage?.(addStageFor, name)}
      />
    </div>
  );
};
