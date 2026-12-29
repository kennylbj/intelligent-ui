import { ConfigProvider, type GlobalToken, theme } from 'antd';
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
} from 'react';

/*
 * What the components have in common: one stylesheet, and the colours and sizes
 * of the theme as variables.
 *
 * A column is a row that wraps. A block takes a whole line of it, and key
 * figures and fields share one. This is left to CSS, because a component can't
 * tell what its children are, and a field that moved to another parent would
 * lose the cursor. No `:has()`: hosts support browsers without it.
 *
 * What is new in a reply fades in. Not in ordinary React code: there, a
 * component that is defined inside another one is new after every change.
 */
const CSS = `
.iui{font-family:var(--ui-font);font-size:var(--ui-size);line-height:1.57;color:var(--ui-ink);overflow-wrap:break-word}
.iui-block{box-sizing:border-box;width:100%;min-width:0}
.iui-col{display:flex;flex-wrap:wrap;align-items:flex-start;gap:14px 16px;min-width:0}
.iui-col>*{flex:1 1 100%;min-width:0;max-width:100%}
.iui-col>svg{flex:none}
.iui-row{display:flex;flex-wrap:wrap;gap:12px}
.iui-row>*{min-width:0;max-width:100%}
.iui-row>.iui-block{flex:1 1 240px;width:auto}
.iui-row>.iui-line{align-self:center}
.iui-row>.iui-button,.iui-row>.iui-check{align-self:flex-end}
.iui-row>.iui-check{align-items:center;min-height:32px}

.iui-section{display:flex;flex-direction:column;gap:12px}
.iui-col>.iui-section{margin-block:7px}
.iui-col>.iui-section:first-child{margin-top:0}
.iui-col>.iui-section:last-child{margin-bottom:0}
.iui-row>.iui-section{padding:16px;border-radius:var(--ui-round);background:var(--ui-panel)}
.iui-title{font-size:calc(var(--ui-size) + 1px);line-height:1.5;font-weight:600}

.iui-stat{box-sizing:border-box;padding:12px 14px;border-radius:var(--ui-round);background:var(--ui-panel)}
.iui-col>.iui-stat,.iui-row>.iui-stat{flex:1 1 max(132px,15%);align-self:stretch;min-width:min-content}
.iui-row>.iui-section .iui-stat{padding:0;background:none}
.iui-label{font-size:var(--ui-small);line-height:1.55;color:var(--ui-muted)}
.iui-figure{margin-top:2px;overflow-wrap:break-word;font-size:calc(var(--ui-size) + 10px);line-height:1.35;font-weight:600}
.iui-sign{margin-inline-start:1px;font-size:.8em}
.iui-unit{margin-inline-start:4px;font-size:var(--ui-small);font-weight:400;color:var(--ui-muted)}

.iui-field{display:flex;flex-direction:column;gap:6px}
.iui-col>.iui-field{flex:1 1 max(196px,30%)}
.iui-row>.iui-field{flex:1 1 180px}
.iui-col>.iui-field:nth-child(2):nth-last-child(7),.iui-col>.iui-field:nth-child(2):nth-last-child(7)~.iui-field{flex-basis:40%}
.iui-col>.iui-field.iui-wide{flex-basis:100%}
.iui-col>.iui-choice,.iui-row>.iui-choice{flex-basis:auto}
.iui-choice [class*="-segmented-group"]{flex-wrap:wrap}
.iui-field>.iui-label{display:flex;justify-content:space-between;gap:12px}
.iui-now{flex:none;max-width:70%;font-size:var(--ui-size);line-height:1.43;color:var(--ui-ink);font-weight:600;font-variant-numeric:tabular-nums}
.iui-now>span{font-weight:400;color:var(--ui-muted)}

.iui-col>.iui-break{display:none}
.iui-col>.iui-field+.iui-to-figures,.iui-col>.iui-stat+.iui-to-fields{display:block;margin-bottom:-14px}

.iui-table [class*="-table-cell"]{font-variant-numeric:tabular-nums}
.iui-table tr:last-child>td[class*="-table-cell"]{border-bottom:0}

.iui-pie{display:flex;flex-wrap:wrap;align-items:center;gap:16px 32px}
.iui-slices{flex:1 1 220px;min-width:0}
.iui-slice{display:flex;align-items:baseline;gap:10px;padding:7px 0}
.iui-slice+.iui-slice{border-top:1px solid var(--ui-line)}
.iui-pie>.iui-head{margin-bottom:0}
.iui-dot{flex:none;width:8px;height:8px;border-radius:3px}
.iui-slice>:nth-child(2){flex:1;min-width:0}
.iui-slice>b{text-align:end;font-weight:600;font-variant-numeric:tabular-nums}
.iui-share{flex:none;min-width:56px;text-align:end;color:var(--ui-muted);font-variant-numeric:tabular-nums}
.iui-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 16px;margin-bottom:8px}
.iui-names{display:flex;flex-wrap:wrap;gap:4px 16px;min-width:0;font-size:var(--ui-small);line-height:1.55;color:var(--ui-muted)}
.iui-title~.iui-names{flex:1 0 100%}
.iui-names>span{display:flex;align-items:baseline;gap:6px;min-width:0}

@keyframes iui-in{from{opacity:0}}
@media (prefers-reduced-motion:no-preference){
[data-intelligent-ui] .iui-col>*,[data-intelligent-ui] .iui-row>*{animation:iui-in var(--ui-fade) ease-out}
}

.iui svg{--ui-line:var(--ui-edge)}
.iui-dark [data-on-white]{--ui-ink:#1f1f1f;--ui-muted:#595959;--ui-line:#d9d9d9;--ui-panel:#f5f5f5;--ui-soft:#e6f4ff;color:#1f1f1f}
`;

/** Whether a colour of the theme is a dark one. */
export const isDark = (color: string): boolean => {
  const [, r = 'ff', g = 'ff', b = 'ff'] = /^#(..)(..)(..)/.exec(color) ?? [];
  const light = [r, g, b].map((part) => Number.parseInt(part, 16));
  return light.reduce((sum, part) => sum + part, 0) < 3 * 128;
};

/**
 * Programs use some of these in pictures, see `THEME` in `src/react/svg.ts`:
 * never rename one.
 */
const variablesOf = (token: GlobalToken): CSSProperties => {
  // On a light page, the plain colours of good and bad are too light for text.
  const tones = isDark(token.colorBgContainer)
    ? {
        '--ui-good': token.colorSuccess,
        '--ui-warn': token.colorWarning,
        '--ui-bad': token.colorError,
        // Bright enough to be read on `--ui-soft`.
        '--ui-accent': token.colorPrimaryHover,
      }
    : {
        '--ui-good': token.colorSuccessTextActive,
        '--ui-warn': token.colorWarningTextActive,
        '--ui-bad': token.colorErrorTextActive,
        '--ui-accent': token.colorPrimary,
      };
  const variables: Record<`--ui-${string}`, string> = {
    ...tones,
    '--ui-soft': token.colorPrimaryBg,
    '--ui-ink': token.colorText,
    '--ui-muted': token.colorTextSecondary,
    // Lines let what is behind them through, or they are lost on a colour.
    '--ui-line': token.colorSplit,
    // The lines of a picture, which are shapes and not only rules.
    '--ui-edge': token.colorFill,
    '--ui-panel': token.colorFillTertiary,
    // Behind a picture. Without a theme it is white.
    '--ui-paper': 'transparent',
    '--ui-round': `${token.borderRadiusLG + 2}px`,
    '--ui-size': `${token.fontSize}px`,
    '--ui-small': `${token.fontSize - 1}px`,
    '--ui-font': token.fontFamily,
    '--ui-fade': token.motion ? '160ms' : '0s',
  };
  return variables as CSSProperties;
};

/** The variables that are set further up, as text. */
const Above = /* @__PURE__ */ createContext('');

/**
 * The box of a component. The outermost one sets the variables, and so does one
 * for which the theme has changed.
 */
export const Box = ({
  className,
  style,
  children,
}: {
  className: string;
  style?: CSSProperties;
  children?: ReactNode;
}) => {
  const { token } = theme.useToken();
  const { csp } = useContext(ConfigProvider.ConfigContext);
  const variables = useMemo(() => variablesOf(token), [token]);
  const own = Object.values(variables).join();
  const scheme = isDark(token.colorBgContainer) ? 'iui iui-dark' : 'iui';
  if (useContext(Above) === own) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <Above.Provider value={own}>
      <style href="intelligent-ui" precedence="low" nonce={csp?.nonce}>
        {CSS}
      </style>
      <div
        className={`${scheme} ${className}`}
        style={{ ...variables, ...style }}
      >
        {children}
      </div>
    </Above.Provider>
  );
};
