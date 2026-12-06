/**
 * motion-harness.tsx — TEST-ONLY mount point for e2e/motion.spec.ts.
 *
 * ?c=<id> mounts real components inside the real ThemeProvider + LocaleProvider
 * with the real global stylesheet. Nothing here is routed or imported by the
 * production app.
 *
 *   drawer    Drawer + [data-testid=open-drawer] trigger
 *   toggle    Toggle sm / md / lg, each in [data-testid=toggle-<size>]
 *   button    Button sm / md / xl, [data-testid=btn-<size>]
 *   skeleton  Skeleton circle [data-testid=skeleton-circle]
 *   modal     Modal + [data-testid=open-modal]
 *   dropdown  Dropdown with [data-testid=dropdown-trigger]
 *   select    Select
 *   popover   Popover with [data-testid=popover-trigger]
 *   probe     One element per one-shot animation class [data-testid=probe-<class>]
 */
import { StrictMode, useState, type ReactElement } from "react";
import { createRoot } from "react-dom/client";

import "../../src/assets/styles/index.css";
import enUS from "../../src/i18n/dictionaries/en-US";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ThemeProvider } from "../../src/contexts/theme/ThemeContext";
import Select from "../../src/components/forms/Select";
import Toggle from "../../src/components/forms/Toggle";
import Button from "../../src/components/ui/Button";
import Drawer from "../../src/components/ui/Drawer";
import Dropdown from "../../src/components/ui/Dropdown";
import Modal from "../../src/components/ui/Modal";
import Popover from "../../src/components/ui/Popover";
import Skeleton from "../../src/components/ui/Skeleton";

const OPTIONS = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Bravo" },
];

const PROBE_CLASSES = ["animate-fade-in", "animate-scale-in", "animate-scale-spring", "animate-bounce-in", "animate-fade-in-up", "animate-slide-up"] as const;

function DrawerCase(): ReactElement {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" data-testid="open-drawer" onClick={() => setOpen(true)}>
                open
            </button>
            <Drawer open={open} onClose={() => setOpen(false)} title="Drawer">
                body
            </Drawer>
        </>
    );
}

function ToggleCase(): ReactElement {
    const [on, setOn] = useState({ sm: false, md: false, lg: false });
    return (
        <div style={{ display: "flex", gap: 24 }}>
            {(["sm", "md", "lg"] as const).map((size) => (
                <div key={size} data-testid={`toggle-${size}`}>
                    <Toggle size={size} checked={on[size]} onChange={(v) => setOn((p) => ({ ...p, [size]: v }))} />
                </div>
            ))}
        </div>
    );
}

function ModalCase(): ReactElement {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" data-testid="open-modal" onClick={() => setOpen(true)}>
                open
            </button>
            <Modal open={open} onClose={() => setOpen(false)} title="Dialog">
                body
            </Modal>
        </>
    );
}

function SelectCase(): ReactElement {
    const [v, setV] = useState<string | number>("");
    return <Select label="Pick" name="pick" options={OPTIONS} value={v} onChange={setV} />;
}

function Harness({ id }: { id: string | null }): ReactElement {
    switch (id) {
        case "drawer":
            return <DrawerCase />;
        case "toggle":
            return <ToggleCase />;
        case "button":
            return (
                <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
                    {(["sm", "md", "xl"] as const).map((size) => (
                        <Button key={size} size={size} data-testid={`btn-${size}`}>
                            {size}
                        </Button>
                    ))}
                </div>
            );
        case "skeleton":
            return (
                <div data-testid="skeleton-circle" style={{ width: 40 }}>
                    <Skeleton variant="circle" width={40} />
                </div>
            );
        case "modal":
            return <ModalCase />;
        case "dropdown":
            return <Dropdown trigger={<button data-testid="dropdown-trigger">menu</button>} items={[{ id: "one", label: "One" }]} />;
        case "select":
            return <SelectCase />;
        case "popover":
            return <Popover trigger={<button data-testid="popover-trigger">pop</button>} content="content" title="Title" />;
        case "probe":
            return (
                <div>
                    {PROBE_CLASSES.map((c) => (
                        <div key={c} data-testid={`probe-${c}`} className={c}>
                            {c}
                        </div>
                    ))}
                </div>
            );
        default:
            return <p>Unknown component id: {String(id)}</p>;
    }
}

const id = new URLSearchParams(window.location.search).get("c");
const root = document.getElementById("root");
if (!root) throw new Error("motion-harness: #root missing");

createRoot(root).render(
    <StrictMode>
        <ThemeProvider>
            <LocaleProvider locale="en" dict={enUS}>
                <div style={{ minHeight: "100vh", padding: 48, background: "var(--bg-surface)" }}>
                    <Harness id={id} />
                </div>
            </LocaleProvider>
        </ThemeProvider>
    </StrictMode>,
);
