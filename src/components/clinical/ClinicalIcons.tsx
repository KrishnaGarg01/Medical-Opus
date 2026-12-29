import type { SVGProps } from "react";

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

function Svg({ size = 16, className, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  );
}

export function GlyphPlus(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function GlyphArrowRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </Svg>
  );
}

export function GlyphArrowLeft(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20 12H5M11 6l-6 6 6 6" />
    </Svg>
  );
}

export function GlyphChevronRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 5l7 7-7 7" />
    </Svg>
  );
}

export function GlyphChevronDown(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 9l7 7 7-7" />
    </Svg>
  );
}

export function GlyphRefresh(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5" />
      <path d="M20 4v4.5h-4.5" />
    </Svg>
  );
}

export function GlyphSearch(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="4" width="11" height="11" />
      <path d="M15 15l5 5" />
    </Svg>
  );
}

export function GlyphPrint(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 9V4h10v5" />
      <rect x="3" y="9" width="18" height="8" />
      <rect x="7" y="14" width="10" height="6" fill="var(--clinical-paper)" />
    </Svg>
  );
}

export function GlyphPlay(props: IconProps) {
  return (
    <Svg {...props}>
      <polygon points="7,5 19,12 7,19" />
    </Svg>
  );
}

export function GlyphCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 13l4.5 4.5L19 7" />
    </Svg>
  );
}

export function GlyphHistory(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="4" width="16" height="16" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </Svg>
  );
}

export function GlyphExternalLink(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 14v6H4V6h6" />
    </Svg>
  );
}

export function GlyphLock(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="11" width="14" height="9" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Svg>
  );
}

export function GlyphClipboard(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="5" width="14" height="15" />
      <rect x="9" y="3" width="6" height="4" fill="var(--clinical-paper)" />
      <path d="M9 11h6M9 15h4" />
    </Svg>
  );
}

export function GlyphAlertTriangle(props: IconProps) {
  return (
    <Svg {...props}>
      <polygon points="12,3 22,20 2,20" />
      <path d="M12 10v4.5M12 17.5v.5" />
    </Svg>
  );
}

export function GlyphHelp(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="4" width="16" height="16" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2.2-2.5 4M12 16.8v.4" />
    </Svg>
  );
}

export function GlyphInfo(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="4" width="16" height="16" />
      <path d="M12 11v6M12 7.5v.5" />
    </Svg>
  );
}
