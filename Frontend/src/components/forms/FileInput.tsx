/**
 * FileInput — Styled file picker with drag-and-drop.
 *
 * Props:
 *   label, name, accept, multiple, disabled
 *   onChange    — (files: FileList) => void
 *   maxSize     — bytes (for validation hint)
 *   preview     — boolean (image thumbnails)
 *   dropzone    — boolean (full drop zone variant)
 *   error
 */
import { CloudArrowUpIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FIELD_BORDER, FIELD_BORDER_ERROR, TRANSITION_COLORS, TRANSITION_SMOOTH } from "@/assets/styles/pre-set-styles";
import { formatText } from "@/i18n/format";
import { useDictionary } from "@/i18n/LocaleProvider";

export interface FileInputProps {
    label?: string;
    name?: string;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    /** Receives the raw FileList on pick/drop, or the remaining File[] after a removal. */
    onChange?: (files: FileList | File[] | null) => void;
    /** Bytes (display hint only). */
    maxSize?: number;
    error?: string;
    preview?: boolean;
    dropzone?: boolean;
}

export function FileInput({ label, name, accept, multiple = false, disabled = false, onChange, maxSize, error, preview = false, dropzone = true }: FileInputProps) {
    const dict = useDictionary();
    const ref = useRef<HTMLInputElement>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [dragging, setDragging] = useState(false);

    const handle = (incoming: FileList | null) => {
        const arr = Array.from(incoming ?? []);
        setFiles(multiple ? arr : arr.slice(0, 1));
        onChange?.(incoming);
    };

    const removeFile = (i: number) => {
        const next = files.filter((_, fi) => fi !== i);
        setFiles(next);
        onChange?.(next);
    };

    if (!dropzone)
        return (
            <div className="font-aumovio">
                {label && <label className="block text-xs font-aumovio-bold text-black/70 dark:text-white/70 mb-stack-sm">{label}</label>}
                <input
                    type="file"
                    name={name}
                    accept={accept}
                    multiple={multiple}
                    disabled={disabled}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => handle(e.target.files)}
                    className={`block w-full text-sm text-grey-500 dark:text-grey-400 file:mr-4 file:py-2 file:px-4 file:rounded-control file:border-0 file:font-aumovio-bold file:text-xs file:bg-orange-400/10 file:text-(--accent-foreground) hover:file:bg-orange-400 hover:file:text-(--on-accent-text) file:cursor-pointer ${TRANSITION_COLORS}`}
                />
            </div>
        );

    return (
        <div className="font-aumovio">
            {label && <label className="block text-xs font-aumovio-bold text-black/70 dark:text-white/70 mb-stack-sm">{label}</label>}
            <div
                onClick={() => !disabled && ref.current?.click()}
                onDragOver={(e: DragEvent<HTMLDivElement>) => {
                    e.preventDefault();
                    !disabled && setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e: DragEvent<HTMLDivElement>) => {
                    e.preventDefault();
                    setDragging(false);
                    handle(e.dataTransfer.files);
                }}
                className={`relative border-2 border-dashed rounded-surface p-8 text-center cursor-pointer
          ${TRANSITION_SMOOTH}
          ${disabled ? "opacity-50 cursor-not-allowed" : ""}
          ${error ? `${FIELD_BORDER_ERROR} bg-danger-100/10` : ""}
          ${dragging ? "border-orange-400 bg-orange-50 dark:bg-orange-400/5 scale-[1.01]" : error ? "" : `${FIELD_BORDER} hover:border-(--field-focus-border) bg-white dark:bg-(--bg-surface-2)`}
          has-focus-visible:border-(--field-focus-border) has-focus-visible:ring-1 has-focus-visible:ring-(--field-focus-border)`}
            >
                <input ref={ref} type="file" name={name} accept={accept} multiple={multiple} className="sr-only" onChange={(e) => handle(e.target.files)} />
                <CloudArrowUpIcon className="w-10 h-10 mx-auto mb-3 text-grey-300 dark:text-grey-600" />
                <p className="text-sm font-aumovio-bold text-black/60 dark:text-white/60">
                    {dict.sharedControls.dropFilesOr} <span className="text-(--accent-foreground)">{dict.sharedControls.browse}</span>
                </p>
                {accept && <p className="mt-stack-xs text-xs text-grey-400">{formatText(dict.sharedControls.acceptedTypes, { types: accept })}</p>}
                {maxSize && <p className="text-xs text-grey-400">{formatText(dict.sharedControls.maxFileSize, { size: (maxSize / 1024 / 1024).toFixed(1) })}</p>}
            </div>
            {files.length > 0 && (
                <ul className="mt-3 space-y-2">
                    {files.map((f, i) => (
                        <li key={i} className="flex items-center gap-2 px-3 py-2 text-sm border rounded-control bg-grey-50 dark:bg-(--bg-surface-3) border-grey-200 dark:border-grey-700">
                            {preview && f.type.startsWith("image/") && <img src={URL.createObjectURL(f)} className="object-cover w-8 h-8 rounded" alt="" />}
                            <span className="flex-1 truncate text-black/70 dark:text-white/70">{f.name}</span>
                            <span className="text-xs text-grey-400 shrink-0">{(f.size / 1024).toFixed(0)} KB</span>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    removeFile(i);
                                }}
                                aria-label={dict.sharedControls.remove}
                                className="transition-colors text-grey-400 hover:text-(--danger-icon)"
                            >
                                <XMarkIcon className="w-4 h-4" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {error && <p className="mt-stack-xs text-xs text-(--danger-foreground) font-aumovio-bold">{error}</p>}
        </div>
    );
}

export default FileInput;
