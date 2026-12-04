import cn from "classnames";
import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "../Button/Button";
import { EmptyComponent } from "../EmptyComponent/EmptyComponent";
import { FieldErrorCaption } from "../../helpers/field/FieldErrorCaption";
import { useFieldPresentation } from "../../helpers/field/useFieldPresentation";
import {
  resolveValueChangeHandler,
  type FieldValidationProps,
  type ValueFieldCallbacks,
} from "../../helpers/validation";
import { FieldLabel } from "../FieldLabel/FieldLabel";
import { Spinner } from "../Spinner/Spinner";
import { CrossIcon, SearchIcon } from "../../icons";
import { useCozyUILocale } from "../../locale";
import type { CustomOption } from "../Select/Select";
import css from "./DialogSelect.module.scss";

const DEFAULT_PAGE_SIZE = 8;
const DEFAULT_DEBOUNCE_MS = 350;

type LoadOptionsParams = {
  search: string;
  page: number;
  pageSize: number;
};

export type DialogSelectLoadOptionsParams = LoadOptionsParams & {
  excludeIds?: string[];
};

type LoadOptionsResult<T, S extends string | number> = {
  options: CustomOption<T, S>[];
  total?: number;
  hasNextPage?: boolean;
};

export type DialogSelectColumn<T, S extends string | number> = {
  key: string;
  title: ReactNode;
  className?: string;
  render: (option: CustomOption<T, S>) => ReactNode;
};

export interface DialogSelectProps<T, S extends string | number>
  extends ValueFieldCallbacks<CustomOption<T, S>>,
    FieldValidationProps {
  value?: CustomOption<T, S> | null;
  placeholder: string;
  loadOptions: (params: DialogSelectLoadOptionsParams) => Promise<LoadOptionsResult<T, S>>;
  /** ID записей, которые не должны попадать в список выбора (передаются в loadOptions). */
  excludeIds?: string[];
  onClear?: () => void;
  onBlur?: React.FocusEventHandler<HTMLDivElement>;
  onFocus?: React.FocusEventHandler<HTMLDivElement>;
  columns?: DialogSelectColumn<T, S>[];
  label?: ReactNode;
  /** Подсказка по наведению на иконку «?» справа от подписи */
  tooltipContent?: ReactNode;
  tooltipPopperClassName?: string;
  title?: ReactNode;
  searchPlaceholder?: string;
  selectButtonText?: string;
  closeButtonText?: string;
  manualButtonText?: string;
  /**
   * When provided, shows a manual-add button in the dialog footer.
   * Receives the trimmed search string. The dialog closes after the callback runs.
   */
  onManualAdd?: (search: string) => void;
  pageSize?: number;
  debounceMs?: number;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  selectedOptionRender?: (option: CustomOption<T, S>) => ReactNode;
}

export const DialogSelect = <T, S extends string | number>({
  value,
  placeholder,
  loadOptions,
  excludeIds,
  onValueChange,
  onChange,
  onBlur,
  onFocus,
  onClear,
  columns,
  label,
  tooltipContent,
  tooltipPopperClassName,
  title,
  searchPlaceholder,
  selectButtonText,
  closeButtonText,
  manualButtonText,
  onManualAdd,
  pageSize = DEFAULT_PAGE_SIZE,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  disabled,
  error,
  suppressError,
  fieldMeta,
  showErrorPolicy,
  className,
  inputClassName,
  selectedOptionRender,
}: DialogSelectProps<T, S>) => {
  const { messages } = useCozyUILocale();
  const resolvedTitle = title ?? messages.dialogSelect.title;
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? messages.dialogSelect.searchPlaceholder;
  const resolvedSelectButtonText =
    selectButtonText ?? messages.dialogSelect.selectButtonText;
  const resolvedCloseButtonText =
    closeButtonText ?? messages.dialogSelect.closeButtonText;
  const resolvedManualButtonText =
    manualButtonText ?? messages.dialogSelect.manualButtonText;

  const field = useFieldPresentation({
    error,
    suppressError,
    fieldMeta,
    showErrorPolicy,
    idPrefix: "dialog-select",
  });
  const handleValueChange = resolveValueChangeHandler<CustomOption<T, S>>({
    onValueChange,
    onChange,
  });

  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [options, setOptions] = useState<CustomOption<T, S>[]>([]);
  const [total, setTotal] = useState<number | undefined>();
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const requestIdRef = useRef(0);

  const tableColumns = useMemo<DialogSelectColumn<T, S>[]>(
    () =>
      columns ?? [
        {
          key: "label",
          title: messages.dialogSelect.columnFullName,
          render: (option) => option.label,
        },
        {
          key: "birthDate",
          title: messages.dialogSelect.columnBirthDate,
          render: (option) => {
            const meta = option.meta as { birthDate?: ReactNode } | undefined;
            return meta?.birthDate ?? messages.common.emptyDash;
          },
        },
      ],
    [columns, messages],
  );

  const totalPages = total ? Math.max(1, Math.ceil(total / pageSize)) : undefined;
  const canGoPrevious = page > 1;
  const canGoNext = totalPages ? page < totalPages : hasNextPage;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, debounceMs);

    return () => window.clearTimeout(timeoutId);
  }, [debounceMs, search]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsLoading(true);

    loadOptions({ search: debouncedSearch, page, pageSize, excludeIds })
      .then((result) => {
        if (requestIdRef.current !== requestId) {
          return;
        }

        setOptions(result.options);
        setTotal(result.total);
        setHasNextPage(result.hasNextPage ?? false);
      })
      .catch(() => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setOptions([]);
        setTotal(undefined);
        setHasNextPage(false);
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });
  }, [debouncedSearch, excludeIds, isOpen, loadOptions, page, pageSize]);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);

    if (!open) {
      setSearch("");
      setDebouncedSearch("");
      setPage(1);
    }
  }, []);

  const handleSelect = useCallback(
    (option: CustomOption<T, S>) => {
      handleValueChange?.(option);
      handleOpenChange(false);
    },
    [handleOpenChange, handleValueChange],
  );

  const selectedContent = value
    ? selectedOptionRender
      ? selectedOptionRender(value)
      : value.label
    : placeholder;

  return (
    <div className={cn(css.wrapper, className)}>
      {label && (
        <FieldLabel
          htmlFor={field.controlId}
          tooltipContent={tooltipContent}
          tooltipPopperClassName={tooltipPopperClassName}
        >
          {label}
        </FieldLabel>
      )}

      <div
        id={field.controlId}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-invalid={field.ariaInvalid}
        aria-describedby={field.ariaDescribedBy}
        className={cn(
          css.input,
          { [css.disabled]: disabled, [css.error]: field.showError },
          inputClassName,
        )}
        onBlur={onBlur}
        onFocus={onFocus}
        onClick={() => !disabled && handleOpenChange(true)}
        onKeyDown={(event) => {
          if (!disabled && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            handleOpenChange(true);
          }
        }}
      >
        <span className={cn(css.selectedOption, { [css.placeholder]: !value })}>
          {selectedContent}
        </span>
        <span className={css.actions}>
          {onClear && value && (
            <Button
              variant="text"
              className={css.clearButton}
              aria-label={messages.dialogSelect.clearAria}
              onClick={(event) => {
                event.stopPropagation();
                onClear();
              }}
            >
              <CrossIcon />
            </Button>
          )}
          <Button
            variant="link"
            className={css.selectButton}
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              handleOpenChange(true);
            }}
          >
            {resolvedSelectButtonText}
          </Button>
        </span>
      </div>

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className={css.dialogContent}>
          <DialogHeader className={css.dialogHeader}>
            <DialogTitle className={css.dialogTitle}>{resolvedTitle}</DialogTitle>
          </DialogHeader>

          <div className={css.search}>
            <SearchIcon className={css.searchIcon} />
            <input
              className={css.searchInput}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={resolvedSearchPlaceholder}
              autoFocus
            />
            {isLoading && <Spinner size="extraSmall" className={css.searchSpinner} />}
          </div>

          <div className={css.tableContainer}>
            <table className={css.table}>
              <thead>
                <tr>
                  {tableColumns.map((column) => (
                    <th key={column.key} className={column.className}>
                      {column.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {options.map((option) => {
                  const isActive = value?.value === option.value;

                  return (
                    <tr
                      key={String(option.value)}
                      className={cn({ [css.activeRow]: isActive })}
                      onClick={() => handleSelect(option)}
                    >
                      {tableColumns.map((column) => (
                        <td key={column.key} className={column.className}>
                          {column.render(option)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {!isLoading && !options.length && (
              <div className={css.emptyState}>
                <EmptyComponent
                  title={messages.dialogSelect.nothingFound}
                  subtitle={messages.dialogSelect.tryDifferentQuery}
                />
              </div>
            )}
          </div>

          <DialogFooter className={css.dialogFooter}>
            <div className={css.pagination}>
              <Button
                variant="secondary"
                size="small"
                disabled={!canGoPrevious || isLoading}
                onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
              >
                {messages.common.back}
              </Button>
              <span className={css.pageInfo}>
                {messages.dialogSelect.pageOf(page, totalPages)}
              </span>
              <Button
                variant="secondary"
                size="small"
                disabled={!canGoNext || isLoading}
                onClick={() => setPage((currentPage) => currentPage + 1)}
              >
                {messages.common.next}
              </Button>
            </div>
            <div className={css.footerActions}>
              {onManualAdd && (
                <Button
                  variant="primary"
                  disabled={!search.trim()}
                  onClick={() => {
                    onManualAdd(search.trim());
                    handleOpenChange(false);
                  }}
                >
                  {resolvedManualButtonText}
                </Button>
              )}
              <Button variant="secondary" onClick={() => handleOpenChange(false)}>
                {resolvedCloseButtonText}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FieldErrorCaption id={field.errorId} message={field.errorMessage} />
    </div>
  );
};
