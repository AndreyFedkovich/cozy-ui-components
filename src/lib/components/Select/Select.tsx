import ReactDOM from "react-dom";
import { autoUpdate, flip, offset as floatingOffset, size, useFloating } from "@floating-ui/react";
import cn from "classnames";
import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FieldErrorCaption } from "../../helpers/field/FieldErrorCaption";
import { useFieldPresentation } from "../../helpers/field/useFieldPresentation";
import {
  resolveValueChangeHandler,
  type FieldValidationProps,
  type ValueFieldCallbacks,
} from "../../helpers/validation";
import { FieldLabel } from "../FieldLabel/FieldLabel";
import { Spinner } from "../Spinner/Spinner";
import { EmptyComponent } from "../EmptyComponent/EmptyComponent";
import { ArrowDownIcon, SearchIcon, CrossIcon } from "../../icons";
import { useCozyUILocale } from "../../locale";
import { Button } from "../Button/Button";
import { Tag } from "../Tag/Tag";
import css from "./Select.module.scss";

const DROPDOWN_MARGIN = 6;

export interface CustomOption<T, S = string> {
  value: S;
  label: string;
  meta?: T;
}

export type SelectColumn<T, S> = {
  key: string;
  title: ReactNode;
  className?: string;
  render: (option: CustomOption<T, S>) => ReactNode;
};

type ModeProps<T, S> =
  | {
      mode: "single";
      value?: CustomOption<T, S> | null;
    }
  | { mode: "multiple"; value: CustomOption<T, S>[] };

type CustomSelectProps<T, S> = ValueFieldCallbacks<CustomOption<T, S>> &
  FieldValidationProps & {
  options?: CustomOption<T, S>[];
  placeholder: string;
  dropdownRender?: (menu: ReactNode) => ReactNode;
  optionRender?: (option: CustomOption<T, S>) => ReactNode;
  selectedOptionRender?: (option: CustomOption<T, S>) => ReactNode;
  tagRender?: (option: CustomOption<T, S>) => ReactNode;
  emptyComponent?: ReactNode;
  dropdownIcon?: ReactNode;
  dropDownClassName?: string;
  optionClassName?: string;
  inputClassName?: string;
  tagClassName?: string;
  searchClassName?: string;
  searchPlaceholder?: string;
  deleteIconClassName?: string;
  onDelete?: (option: CustomOption<T, S>) => void;
  onClear?: () => void;
  icon?: ReactNode;
  label?: ReactNode;
  /** Подсказка по наведению на иконку «?» справа от подписи */
  tooltipContent?: ReactNode;
  tooltipPopperClassName?: string;
  onSearch?: (value: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
  onClose?: () => void;
  portalTarget?: Element;
  onBlur?: React.FocusEventHandler<HTMLDivElement>;
  onFocus?: React.FocusEventHandler<HTMLDivElement>;
  template?: "list" | "table";
  columns?: SelectColumn<T, S>[];
  total?: number;
  /** Free-form tag entry in the trigger (multiple mode). */
  allowCreate?: boolean;
  /** Map free-form text to an option. Default: `{ value, label }` from trimmed input. */
  createOption?: (input: string) => CustomOption<T, S>;
  /** When false, the dropdown is never shown (tags-only control). Default: true. */
  showDropdown?: boolean;
} & ModeProps<T, S>;

const matchesDraft = <T, S>(option: CustomOption<T, S>, draft: string) =>
  String(option.value) === draft || option.label === draft;

const SelectedOptions = <T, S>({
  value,
  selectedOptionRender,
  tagRender,
  onDelete,
}: Pick<
  CustomSelectProps<T, S>,
  "value" | "selectedOptionRender" | "tagRender" | "onDelete"
>): React.ReactElement | null => {
  if (!value) {
    return null;
  }

  if (!Array.isArray(value)) {
    return (
      <span className={cn(css.selectedOption, "truncate")}>
        {selectedOptionRender ? selectedOptionRender(value) : value.label}
      </span>
    );
  }

  return (
    <>
      {value.map((item, index) =>
        tagRender ? (
          <React.Fragment key={index}>{tagRender(item)}</React.Fragment>
        ) : (
          <Tag
            isSmall
            key={index}
            {...(onDelete && {
              onClick: () => onDelete?.(item),
            })}
          >
            {item.label}
          </Tag>
        ),
      )}
    </>
  );
};

interface SearchProps<T, S> extends Pick<
  CustomSelectProps<T, S>,
  "onSearch" | "searchClassName" | "isLoading"
> {
  searchValue: string;
  placeholder?: string;
}

const Search = <T, S>({
  onSearch,
  searchClassName,
  searchValue,
  isLoading,
  placeholder,
}: SearchProps<T, S>) => (
  <div className={cn(css.search, searchClassName)}>
    <SearchIcon className={css.search__icon} />
    <input
      className={css.search__input}
      value={searchValue}
      onChange={(e) => onSearch?.(e.target.value)}
      placeholder={placeholder}
    />
    {isLoading && <Spinner size="extraSmall" className={css.search__spinner} />}
  </div>
);

interface DropdownProps<T, S> extends Pick<
  CustomSelectProps<T, S>,
  | "value"
  | "options"
  | "optionClassName"
  | "optionRender"
  | "onSearch"
  | "searchClassName"
  | "isLoading"
  | "searchPlaceholder"
> {
  onChange: (value: CustomOption<T, S>) => void;
  searchValue: string;
  allowCreate?: boolean;
  onCreate?: () => void;
  showCreateOption?: boolean;
}

const Dropdown = <T, S>({
  value,
  options,
  optionClassName,
  optionRender,
  onChange,
  onSearch,
  searchClassName,
  isLoading,
  searchValue,
  searchPlaceholder,
  allowCreate,
  onCreate,
  showCreateOption,
}: DropdownProps<T, S>): React.ReactElement | null => {
  const checkIsActive = (option: CustomOption<T, S>) =>
    Array.isArray(value)
      ? value.some((item) => item.value === option.value)
      : value?.value === option.value;

  const showInlineSearch = !!onSearch && !allowCreate;
  const hasOptions = options && !!options.length;

  return (
    <>
      {showInlineSearch && (
        <Search
          onSearch={onSearch}
          searchValue={searchValue}
          searchClassName={searchClassName}
          isLoading={isLoading}
          placeholder={searchPlaceholder}
        />
      )}
      {hasOptions || showCreateOption ? (
        <ul className={cn({ [css.withSearch]: showInlineSearch })}>
          {showCreateOption && (
            <li
              className={cn(css.option, css.createOption, optionClassName)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onCreate}
            >
              <span className="block min-w-0 truncate">Создать „{searchValue.trim()}“</span>
            </li>
          )}
          {options?.map((option, index) => {
            const isActive = checkIsActive(option);
            const isPrevActive = options[index - 1] && checkIsActive(options[index - 1]);
            const isNextActive = options[index + 1] && checkIsActive(options[index + 1]);

            return (
              <li
                key={`${option.value}${index}`}
                className={cn(
                  css.option,
                  {
                    [css.option_active]: isActive,
                    [css.option_active_prev_active]: isPrevActive,
                    [css.option_active_next_active]: isNextActive,
                  },
                  optionClassName,
                )}
                onMouseDown={allowCreate ? (e) => e.preventDefault() : undefined}
                onClick={() => onChange(option)}
              >
                <span className="block min-w-0 truncate">
                  {optionRender ? optionRender(option) : option.label}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        !isLoading && <EmptyComponent />
      )}
    </>
  );
};

interface TableDropdownProps<T, S> extends Pick<
  CustomSelectProps<T, S>,
  | "value"
  | "options"
  | "onSearch"
  | "searchClassName"
  | "isLoading"
  | "searchPlaceholder"
  | "columns"
  | "total"
  | "onDelete"
> {
  mode: "single" | "multiple";
  onChange: (value: CustomOption<T, S>) => void;
  searchValue: string;
}

const TableDropdown = <T, S>({
  value,
  options,
  onChange,
  onDelete,
  onSearch,
  searchClassName,
  isLoading,
  searchValue,
  searchPlaceholder,
  columns,
  total,
  mode,
}: TableDropdownProps<T, S>): React.ReactElement | null => {
  const checkIsActive = (option: CustomOption<T, S>) =>
    Array.isArray(value)
      ? value.some((item) => item.value === option.value)
      : value?.value === option.value;

  const handleRowToggle = (option: CustomOption<T, S>, isActive: boolean) => {
    if (mode === "multiple" && isActive && onDelete) {
      onDelete(option);
      return;
    }
    onChange(option);
  };

  const totalLabel = total ?? options?.length ?? 0;
  const safeColumns = columns ?? [];

  return (
    <div className={css.tableTemplate}>
      {onSearch && (
        <Search
          onSearch={onSearch}
          searchValue={searchValue}
          searchClassName={searchClassName}
          isLoading={isLoading}
          placeholder={searchPlaceholder}
        />
      )}
      <div className={css.tableContainer}>
        {options && options.length ? (
          <table className={css.table}>
            <thead>
              <tr>
                <th className={css.checkboxCell} aria-label="" />
                {safeColumns.map((column) => (
                  <th key={column.key} className={column.className}>
                    {column.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {options.map((option, index) => {
                const isActive = checkIsActive(option);
                return (
                  <tr
                    key={`${String(option.value)}${index}`}
                    className={cn({ [css.activeRow]: isActive })}
                    onClick={() => handleRowToggle(option, isActive)}
                  >
                    <td className={css.checkboxCell}>
                      <input
                        type="checkbox"
                        className={css.checkbox}
                        checked={isActive}
                        readOnly
                        tabIndex={-1}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => handleRowToggle(option, isActive)}
                      />
                    </td>
                    {safeColumns.map((column) => (
                      <td key={column.key} className={column.className}>
                        {column.render(option)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          !isLoading && <EmptyComponent />
        )}
      </div>
      <div className={css.footerTotal}>Всего {totalLabel}</div>
    </div>
  );
};

export const Select = <T, S extends string | number>({
  options,
  value,
  mode,
  placeholder,
  onValueChange,
  onChange,
  onBlur,
  onFocus,
  dropdownRender,
  optionRender,
  selectedOptionRender,
  dropdownIcon,
  tagRender,
  dropDownClassName,
  optionClassName,
  inputClassName,
  deleteIconClassName,
  onDelete,
  onClear,
  label,
  tooltipContent,
  tooltipPopperClassName,
  onSearch,
  searchClassName,
  searchPlaceholder,
  isLoading,
  disabled,
  onClose,
  portalTarget,
  error,
  suppressError,
  fieldMeta,
  showErrorPolicy,
  template = "list",
  columns,
  total,
  allowCreate = false,
  createOption,
  showDropdown = true,
}: CustomSelectProps<T, S>) => {
  const { messages } = useCozyUILocale();
  const field = useFieldPresentation({
    error,
    suppressError,
    fieldMeta,
    showErrorPolicy,
    idPrefix: "select",
  });
  const handleValueChange = resolveValueChangeHandler<CustomOption<T, S>>({
    onValueChange,
    onChange,
  });

  const isCreatable = allowCreate && mode === "multiple";
  const canShowDropdown = showDropdown !== false;

  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropDownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);

  const [searchValue, setSearchValue] = useState("");
  const resolvedPortalTarget =
    portalTarget ?? (isMounted && typeof document !== "undefined" ? document.body : undefined);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleSearch = useCallback(
    (next: string) => {
      setSearchValue(next);
      onSearch?.(next);
    },
    [onSearch],
  );

  const commitCreate = useCallback(
    (raw: string) => {
      if (!isCreatable) {
        return;
      }

      const trimmed = raw.trim();
      if (!trimmed) {
        return;
      }

      const option =
        createOption?.(trimmed) ??
        ({ value: trimmed as S, label: trimmed } as CustomOption<T, S>);

      if (Array.isArray(value) && value.some((item) => item.value === option.value)) {
        handleSearch("");
        return;
      }

      handleValueChange?.(option);
      handleSearch("");
    },
    [createOption, handleSearch, handleValueChange, isCreatable, value],
  );

  useEffect(() => {
    if (!isOpen || !canShowDropdown) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        (!dropDownRef.current || !dropDownRef.current.contains(event.target as Node))
      ) {
        handleSearch("");
        setIsOpen(false);
        onClose?.();
      }
    };

    document.addEventListener("mousedown", handleClickOutside, true);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside, true);
    };
  }, [canShowDropdown, handleSearch, isOpen, onClose]);

  const { refs, floatingStyles, update } = useFloating({
    strategy: "absolute",
    placement: "bottom-start",
    open: isOpen && canShowDropdown,
    whileElementsMounted: (reference, floating, updatePosition) =>
      autoUpdate(reference, floating, updatePosition, {
        ancestorScroll: false,
        elementResize: true,
        ancestorResize: true,
        layoutShift: true,
      }),
    middleware: [
      floatingOffset(DROPDOWN_MARGIN),
      flip({
        fallbackPlacements: ["top-start", "bottom-start"],
      }),
      size({
        apply({ rects, elements }) {
          const nextWidth = `${Math.round(rects.reference.width)}px`;
          if (elements.floating.style.width !== nextWidth) {
            elements.floating.style.width = nextWidth;
          }
        },
      }),
    ],
  });

  const setReference = useCallback(
    (node: HTMLDivElement | null) => {
      inputRef.current = node;
      refs.setReference(node);
    },
    [refs],
  );

  const setFloating = useCallback(
    (node: HTMLDivElement | null) => {
      dropDownRef.current = node;
      refs.setFloating(node);
    },
    [refs],
  );

  useEffect(() => {
    if (!isOpen || !canShowDropdown) {
      return;
    }

    update();
  }, [canShowDropdown, isOpen, update]);

  const handleChange = useCallback(
    (newValue: CustomOption<T, S>) => {
      handleValueChange?.(newValue);

      handleSearch("");
      onClose?.();

      if (mode === "single") {
        setIsOpen(false);
      }
    },
    [handleSearch, handleValueChange, mode, onClose],
  );

  const draft = searchValue.trim();
  const showCreateOption =
    isCreatable &&
    canShowDropdown &&
    template === "list" &&
    !!draft &&
    !(options?.some((option) => matchesDraft(option, draft)) ?? false) &&
    !(Array.isArray(value) && value.some((option) => matchesDraft(option, draft)));

  const renderDropdown = useCallback(() => {
    if (!canShowDropdown) {
      return null;
    }

    const dropdownContent = (
      <div
        ref={setFloating}
        className={cn(
          css.dropdown,
          {
            [css.dropdown_visible]: isOpen,
            [css.dropdown_table]: template === "table",
          },
          dropDownClassName,
        )}
        style={floatingStyles}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={cn(
            css.dropdownContent,
            template === "table" && css.dropdownContent_table,
          )}
        >
          {(() => {
            const menu =
              template === "table" ? (
                <TableDropdown
                  value={value}
                  options={options}
                  onChange={handleChange}
                  onDelete={onDelete}
                  {...(onSearch && { onSearch: handleSearch })}
                  searchClassName={searchClassName}
                  isLoading={isLoading}
                  searchValue={searchValue}
                  searchPlaceholder={searchPlaceholder}
                  columns={columns}
                  total={total}
                  mode={mode}
                />
              ) : (
                <Dropdown
                  value={value}
                  options={options}
                  optionClassName={optionClassName}
                  optionRender={optionRender}
                  onChange={handleChange}
                  {...((onSearch || isCreatable) && { onSearch: handleSearch })}
                  searchClassName={searchClassName}
                  isLoading={isLoading}
                  searchValue={searchValue}
                  searchPlaceholder={searchPlaceholder}
                  allowCreate={isCreatable}
                  showCreateOption={showCreateOption}
                  onCreate={() => commitCreate(searchValue)}
                />
              );
            return dropdownRender ? dropdownRender(menu) : menu;
          })()}
        </div>
      </div>
    );

    if (resolvedPortalTarget) {
      return ReactDOM.createPortal(dropdownContent, resolvedPortalTarget);
    }

    return dropdownContent;
  }, [
    canShowDropdown,
    commitCreate,
    dropDownClassName,
    dropdownRender,
    floatingStyles,
    handleChange,
    handleSearch,
    isCreatable,
    isLoading,
    isOpen,
    onSearch,
    optionClassName,
    optionRender,
    options,
    resolvedPortalTarget,
    template,
    columns,
    total,
    mode,
    onDelete,
    searchClassName,
    searchPlaceholder,
    searchValue,
    setFloating,
    showCreateOption,
    value,
  ]);

  const dropdown = useMemo(
    () => (isMounted && canShowDropdown ? renderDropdown() : null),
    [canShowDropdown, isMounted, renderDropdown],
  );

  const hasValue = Array.isArray(value) ? !!value.length : !!value;
  const showPlaceholder = !hasValue && !searchValue;
  const canAddDraft = !!searchValue.trim() && !disabled;

  const focusInlineInput = useCallback(() => {
    inlineInputRef.current?.focus();
  }, []);

  const handleTriggerClick = () => {
    if (disabled) {
      return;
    }

    if (isCreatable) {
      focusInlineInput();
      if (canShowDropdown) {
        setIsOpen(true);
      }
      return;
    }

    if (!canShowDropdown) {
      return;
    }

    if (value) {
      handleSearch("");
      onClose?.();
    }
    setIsOpen((open) => !open);
  };

  const handleInlineKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      event.stopPropagation();
      commitCreate(searchValue);
      return;
    }

    if (event.key === "Backspace" && !searchValue && Array.isArray(value) && value.length && onDelete) {
      event.preventDefault();
      event.stopPropagation();
      onDelete(value[value.length - 1]);
      return;
    }

    if (event.key === "Escape" && canShowDropdown && isOpen) {
      event.stopPropagation();
      setIsOpen(false);
      handleSearch("");
      onClose?.();
    }
  };

  const showArrow = canShowDropdown;

  return (
    <div className={css.wrapper}>
      {label && (
        <FieldLabel
          htmlFor={field.controlId}
          tooltipContent={tooltipContent}
          tooltipPopperClassName={tooltipPopperClassName}
        >
          {label}
        </FieldLabel>
      )}

      <div className={css.container} ref={containerRef}>
        <div
          role="button"
          id={field.controlId}
          tabIndex={isCreatable || disabled ? -1 : 0}
          ref={setReference}
          aria-invalid={field.ariaInvalid}
          aria-describedby={field.ariaDescribedBy}
          className={cn(
            css.input,
            { [css.disabled]: disabled, [css.input_creatable]: isCreatable },
            field.showError && css.error,
            inputClassName,
          )}
          onBlur={onBlur}
          onFocus={onFocus}
          onClick={handleTriggerClick}
        >
          <div
            className={cn(css.selectedOptionContainer, {
              [css.selectedOptionContainer_creatable]: isCreatable,
            })}
          >
            {isCreatable ? (
              <div className={css.tagContainer}>
                <SelectedOptions
                  value={value}
                  selectedOptionRender={selectedOptionRender}
                  tagRender={tagRender}
                  onDelete={onDelete}
                />
                <input
                  ref={inlineInputRef}
                  className={css.inlineInput}
                  value={searchValue}
                  disabled={disabled}
                  placeholder={showPlaceholder ? placeholder : undefined}
                  onChange={(e) => {
                    handleSearch(e.target.value);
                    if (canShowDropdown && !isOpen) {
                      setIsOpen(true);
                    }
                  }}
                  onKeyDown={handleInlineKeyDown}
                  onBlur={() => commitCreate(searchValue)}
                  onClick={(e) => e.stopPropagation()}
                  onFocus={() => {
                    if (canShowDropdown) {
                      setIsOpen(true);
                    }
                  }}
                />
              </div>
            ) : hasValue ? (
              Array.isArray(value) ? (
                <div className={css.tagContainer}>
                  <SelectedOptions
                    value={value}
                    selectedOptionRender={selectedOptionRender}
                    tagRender={tagRender}
                    onDelete={onDelete}
                  />
                </div>
              ) : (
                <SelectedOptions
                  value={value}
                  selectedOptionRender={selectedOptionRender}
                  tagRender={tagRender}
                  onDelete={onDelete}
                />
              )
            ) : (
              <span className={cn(css.placeHolder, "truncate")}>{placeholder}</span>
            )}
          </div>
          <div className={css.iconContainer}>
            {isCreatable && (
              <>
                <Button
                  variant="text"
                  className={css.addButton}
                  disabled={!canAddDraft}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    commitCreate(searchValue);
                  }}
                >
                  {messages.common.add}
                </Button>
                {(onClear && hasValue) || showArrow ? (
                  <div className={css.divider}>
                    <div />
                  </div>
                ) : null}
              </>
            )}

            {onClear && hasValue && (
              <>
                <Button
                  variant="text"
                  className={cn(css.deleteIcon, deleteIconClassName)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onClear();
                  }}
                >
                  <span>
                    <CrossIcon />
                  </span>
                </Button>
                {showArrow && (
                  <div className={css.divider}>
                    <div />
                  </div>
                )}
              </>
            )}

            {showArrow &&
              (dropdownIcon || (
                <Button
                  variant="text"
                  className={cn(css.arrowIcon, {
                    [css.arrowIconExpanded]: isOpen,
                  })}
                >
                  <ArrowDownIcon />
                </Button>
              ))}
          </div>
        </div>
        {dropdown}
      </div>
      <FieldErrorCaption id={field.errorId} message={field.errorMessage} />
    </div>
  );
};
