import React, { ReactNode } from "react";
import cn from "classnames";
import { EmptyIcon } from "../../icons";
import { useCozyUILocale } from "../../locale";
import css from "./EmptyComponent.module.scss";

interface EmptyComponentProps {
  svg?: React.ReactNode;
  title?: string;
  /** Secondary line under the title (alias of {@link subtitle}). */
  description?: string;
  subtitle?: string;
  content?: ReactNode;
  className?: string;
}

export const EmptyComponent: React.FC<EmptyComponentProps> = ({
  svg = <EmptyIcon />,
  title,
  description,
  subtitle,
  content,
  className,
}) => {
  const { messages } = useCozyUILocale();
  const resolvedTitle = title ?? messages.empty.title;
  const secondary = description ?? subtitle;
  return (
    <div className={cn(css.emptyComponent, className)}>
      <div className={css.svgWrapper}>{svg}</div>
      {resolvedTitle && <span className={css.title}>{resolvedTitle}</span>}
      {secondary && <span className={css.subtitle}>{secondary}</span>}
      {content && content}
    </div>
  );
};
