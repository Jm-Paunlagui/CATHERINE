"use client";

/**
 * AdminManagement.view.tsx — Access Control feature view (Super Admin / Admin / User).
 *
 * Presentation layer only. Imports useAdminManagement hook and Aumovio
 * components. Never imports adminmanagement.api.ts directly.
 *
 * Layout:
 *   - Page header (title + description)
 *   - "Add Admin" button + record count Badge
 *   - Admin table (Username, Name, Role badge, Status, Permissions, Integrity, Actions)
 *
 *   Modals:
 *     - Add Admin modal (account search → role + permission flags)
 *     - Edit modal (role only)
 *     - Reset Password confirmation modal
 *     - Reset Signature confirmation modal
 *     - Revoke/Delete Access flow (RevokeAdminModal — mandatory backup download,
 *       Revoke primary action, Delete Permanently secondary/edge-case)
 *
 * Wrapped in ErrorBoundary.
 */

import { ArrowPathIcon, KeyIcon, MagnifyingGlassIcon, PencilIcon, ShieldCheckIcon, TrashIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import { useEffect, useMemo } from "react";
import type { Role } from "@/types/auth";
import { ANIMATE_ENTER_UP, ANIMATE_PAGE_ENTER, HOVER_LIFT_SM, TRANSITION_SMOOTH, staggerDelay, PAGE_GUTTER } from "@/assets/styles/pre-set-styles";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import ErrorBoundary from "@/components/feedback/ErrorBoundary";
import { Input } from "@/components/forms/Input";
import { Select } from "@/components/forms/Select";
import { Badge } from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import { Table } from "@/components/ui/Table";
import type { TableColumn } from "@/components/ui/Table";
import { Tooltip } from "@/components/ui/Tooltip";
import { usePagination } from "@/hooks/usePagination";
import { DEFAULT_PAGE_SIZE, buildPageSizeOptions } from "@/utils/pagination";
import type { AdminRecord, AdminSearchAccount } from "@/features/systemadmin/adminmanagement/adminmanagement.api";
import { useAdminManagement } from "@/features/systemadmin/adminmanagement/adminmanagement.hook";
import type { AccessPolicy } from "@/features/systemadmin/adminmanagement/adminmanagement.hook";
import { PermissionCluster } from "@/features/systemadmin/adminmanagement/components/PermissionCluster";
import { PermissionFlagsFieldset } from "@/features/systemadmin/adminmanagement/components/PermissionFlagsFieldset";
import { RevokeAdminModal } from "@/features/systemadmin/adminmanagement/components/RevokeAdminModal";
import { TempPasswordBadge } from "@/features/systemadmin/adminmanagement/components/TempPasswordBadge";
import { TemporaryPasswordRecipient } from "@/features/systemadmin/adminmanagement/components/TemporaryPasswordRecipient";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

// ─── Role options for Select ───────────────────────────────────────────────────

const ROLE_BADGE_VARIANTS: Record<Role, "purple" | "orange" | "cyan"> = {
    SUPER_ADMIN: "purple",
    ADMIN: "orange",
    USER: "cyan",
};

// ─── Table column definitions ─────────────────────────────────────────────────

/** One table row: the admin record plus the `id` `Table` keys on. */
type AdminRow = AdminRecord & { id: string; _rowClassName: string };

/** Row-action callback. */
type RowHandler = (row: AdminRecord) => void;

/**
 * Build column definitions for the Admin table.
 *
 * @param onEdit
 * @param onResetPw
 * @param onResetSig
 * @param onRevoke - opens the Revoke/Delete flow (RevokeAdminModal)
 * @param onPermissions - null when caller is not SUPER_ADMIN; cluster is still shown read-only
 * @param policy - which actions this caller may take on a row
 */
function buildColumns(onEdit: RowHandler, onResetPw: RowHandler, onResetSig: RowHandler, onRevoke: RowHandler, onPermissions: RowHandler | null, policy: AccessPolicy, text: SystemAdminText["adminManagement"]["components"]["permissionCluster"], viewText: SystemAdminText["adminManagement"]["view"]): TableColumn<AdminRow>[] {
    return [
        {
            key: "username",
            label: viewText.columns.username,
            sortable: true,
        },
        {
            key: "name",
            label: viewText.columns.name,
            render: (row) => <span className={row.isActive === "N" ? "opacity-45" : ""}>{row.firstName || row.lastName ? `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim() : <span className="text-grey-400 italic text-xs">{viewText.noProfileName}</span>}</span>,
        },
        {
            key: "role",
            label: viewText.columns.role,
            render: (row) => (
                <Badge variant={row.isActive === "N" ? "grey" : (ROLE_BADGE_VARIANTS[row.role] ?? "grey")} pill>
                    {row.role ? viewText.roles[row.role] : "—"}
                </Badge>
            ),
        },
        {
            key: "isActive",
            label: viewText.columns.status,
            render: (row) => (
                <div className="flex flex-wrap items-center gap-1.5">
                    {row.isActive === "N" ? (
                        <Badge variant="red" dot>
                            {viewText.inactive}
                        </Badge>
                    ) : (
                        <Badge variant="green" dot>
                            {viewText.active}
                        </Badge>
                    )}
                    <TempPasswordBadge expiresAt={row.tempPasswordExpiresAt} />
                </div>
            ),
        },
        {
            key: "permissions",
            label: viewText.columns.permissions,
            render: (row) => <PermissionCluster row={row} onClick={onPermissions ? () => onPermissions(row) : undefined} text={text} />,
        },
        {
            key: "signatureValid",
            label: viewText.columns.integrity,
            render: (row) =>
                row.signatureValid ? (
                    <Badge variant="green" dot>
                        {viewText.valid}
                    </Badge>
                ) : (
                    <Badge variant="red" dot>
                        {viewText.tampered}
                    </Badge>
                ),
        },
        {
            key: "updatedAt",
            label: viewText.columns.lastUpdated,
            render: (row) =>
                row.updatedAt ? (
                    <Tooltip content={viewText.updatedBy.replace("{name}", row.updatedBy ?? "system")} placement="top">
                        <span className="text-xs text-grey-500 dark:text-grey-400 cursor-default">{new Date(row.updatedAt).toLocaleDateString()}</span>
                    </Tooltip>
                ) : (
                    <span className="text-xs text-grey-300 dark:text-grey-600">—</span>
                ),
        },
        {
            key: "actions",
            label: viewText.columns.actions,
            render: (row) => <RowActions row={row} policy={policy} label={String(row.username)} onEdit={onEdit} onResetPw={onResetPw} onResetSig={onResetSig} onRevoke={onRevoke} onPermissions={onPermissions} text={viewText} />,
        },
    ];
}

// ─── Row actions ──────────────────────────────────────────────────────────────

interface RowActionsProps {
    row: AdminRecord;
    policy: AccessPolicy;
    label: string;
    onEdit: RowHandler;
    onResetPw: RowHandler;
    onResetSig: RowHandler;
    onRevoke: RowHandler;
    onPermissions: RowHandler | null;
    text: SystemAdminText["adminManagement"]["view"];
}

/**
 * The action buttons for one admin row, filtered by the caller's access
 * policy — an ADMIN sees Reset Password on User rows only; everything else is
 * Super Admin only. The API enforces the same rules; this only hides what
 * would be refused.
 */
function RowActions({ row, policy, label, onEdit, onResetPw, onResetSig, onRevoke, onPermissions, text }: RowActionsProps) {
    const canEdit = policy.canEdit(row);
    const canResetPw = policy.canResetPassword(row);
    const canResetSig = !row.signatureValid && policy.canResetSignature();
    const canRevoke = policy.canRevoke();
    if (!canEdit && !canResetPw && !canResetSig && !onPermissions && !canRevoke) {
        return <span className="text-xs text-grey-300 dark:text-grey-600">—</span>;
    }
    return (
        <div className="flex items-center gap-2">
            {canEdit && <Button size="xs" variant="ghost" leftIcon={PencilIcon} onClick={() => onEdit(row)} aria-label={text.edit.replace("{user}", label)} />}
            {canResetPw && <Button size="xs" variant="warning" leftIcon={ShieldCheckIcon} onClick={() => onResetPw(row)} aria-label={text.resetPasswordFor.replace("{user}", label)} />}
            {canResetSig && <Button size="xs" variant="accent" leftIcon={ArrowPathIcon} onClick={() => onResetSig(row)} aria-label={text.resetSignatureFor.replace("{user}", label)} />}
            {onPermissions && <Button size="xs" variant="ghost" leftIcon={KeyIcon} onClick={() => onPermissions(row)} aria-label={text.editPermissionsFor.replace("{user}", label)} />}
            {canRevoke && <Button size="xs" variant="danger" leftIcon={TrashIcon} onClick={() => onRevoke(row)} aria-label={text.revokeOrDeleteFor.replace("{user}", label)} />}
        </div>
    );
}

// ─── Account Search UI ──────────────────────────────────────────────────────────

interface AccountSearchSectionProps {
    searchQuery: string;
    setSearchQuery: (q: string) => void;
    debouncedQuery: string;
    searchResults: AdminSearchAccount[];
    searchLoading: boolean;
    isDebouncing: boolean;
    onSelect: (account: AdminSearchAccount) => void;
    onClear: () => void;
    selectedAccount: AdminSearchAccount | null;
    text: SystemAdminText["adminManagement"]["view"];
}

/** Account search section used inside the Add Admin modal. */
function AccountSearchSection({ searchQuery, setSearchQuery, debouncedQuery, searchResults, searchLoading, isDebouncing, onSelect, onClear, selectedAccount, text }: AccountSearchSectionProps) {
    return (
        <>
            {!selectedAccount && (
                <>
                    <Input
                        id="adminManagementAccountSearch"
                        name="adminManagementAccountSearch"
                        label={text.searchAccount}
                        placeholder={text.searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            if (!e.target.value) onClear();
                        }}
                        leftIcon={MagnifyingGlassIcon}
                        required
                    />

                    {(searchLoading || (isDebouncing && searchQuery)) && <p className="text-xs text-grey-400 dark:text-grey-500 pl-1">{searchLoading ? text.searching : text.typing}</p>}

                    {!searchLoading && !isDebouncing && searchResults.length > 0 && (
                        <ul className="border rounded-surface divide-y divide-grey-100 dark:divide-grey-700 overflow-hidden border-grey-200 dark:border-grey-700 max-h-48 overflow-y-auto">
                            {searchResults.map((acct, idx) => (
                                <li key={`${acct.username}-${idx}`} className={`p-4 cursor-pointer flex items-center justify-between text-sm hover:bg-orange-400/8 dark:hover:bg-orange-400/15 ${TRANSITION_SMOOTH}`} onClick={() => onSelect(acct)} role="option" aria-selected={false}>
                                    <span className="font-aumovio text-black/80 dark:text-white/80">
                                        {acct.username} — {acct.firstName} {acct.lastName}
                                    </span>
                                    {acct.isAdmin && (
                                        <Badge variant="purple" size="xs">
                                            {text.alreadyAdmin}
                                        </Badge>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}

                    {!searchLoading && !isDebouncing && debouncedQuery.trim() && searchResults.length === 0 && <p className="text-xs text-black/40 dark:text-white/40 pl-1 italic">{text.noAccountsFound.replace("{query}", debouncedQuery.trim())}</p>}

                    {!searchQuery && <p className="text-xs text-black/40 dark:text-white/40 pl-1">{text.startAccountSearch}</p>}
                </>
            )}

            {selectedAccount && (
                <div className="flex items-center gap-3 p-4 rounded-surface bg-success-100/40 dark:bg-success-400/10 border border-success-400/30">
                    <ShieldCheckIcon className="w-5 h-5 text-(--success-icon) shrink-0" />
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-aumovio-bold text-black/80 dark:text-white/80 truncate">
                            {selectedAccount.firstName} {selectedAccount.lastName}
                        </p>
                        <p className="text-xs text-black/50 dark:text-white/50">{selectedAccount.username}</p>
                    </div>
                    <Button size="xs" variant="ghost" onClick={onClear} aria-label={text.clearSelectedAccount}>
                        {text.change}
                    </Button>
                </div>
            )}
        </>
    );
}

// ─── View ─────────────────────────────────────────────────────────────────────

function AdminManagementView({ text }: { text: SystemAdminText["adminManagement"] }) {
    const hook = useAdminManagement(text.messages);
    const roleOptions: { value: Role; label: string }[] = [
        { value: "SUPER_ADMIN", label: text.view.roles.SUPER_ADMIN },
        { value: "ADMIN", label: text.view.roles.ADMIN },
        { value: "USER", label: text.view.roles.USER },
    ];

    // Trigger search when the debounced query changes while the Add modal is open.
    const { addModalOpen, executeSearch, debouncedQuery } = hook;
    useEffect(() => {
        if (addModalOpen) {
            executeSearch(debouncedQuery);
        }
    }, [debouncedQuery, addModalOpen, executeSearch]);

    const isSuperAdmin = hook.policy.isSuperAdmin;
    const addRoleOptions = roleOptions.filter((o) => hook.policy.addableRoles.includes(o.value));

    const columns = buildColumns(hook.openEditModal, hook.openResetPwModal, hook.openResetSigModal, hook.openRevokeModal, isSuperAdmin ? hook.openPermissionsModal : null, hook.policy, text.components.permissionCluster, text.view);

    // Normalise rows so Table's id lookup works.
    // Inactive admins are visually muted via row-level className passed to Table.
    const adminTableData: AdminRow[] = hook.admins.map((a) => ({
        ...a,
        id: a.username,
        _rowClassName: a.isActive === "N" ? "opacity-50" : "",
    }));

    const adminPagination = usePagination({ items: adminTableData, defaultPageSize: DEFAULT_PAGE_SIZE });
    const adminPageSizeOptions = useMemo(() => buildPageSizeOptions(adminTableData.length), [adminTableData.length]);

    return (
        <div className={`${PAGE_GUTTER} py-6 flex flex-col gap-4 h-full ${ANIMATE_PAGE_ENTER}`}>
            {/* ── Header ──────────────────────────────────────────────────── */}
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-aumovio-bold text-black dark:text-white tracking-tight">{text.title}</h1>
                <p className="text-sm text-black/60 dark:text-white/60">{text.description}</p>
            </div>
            {/* View-level API error — suppressed while any modal is open (modal renders its own) */}
            {!hook.addModalOpen && !hook.editModalOpen && !hook.resetPwModalOpen && !hook.resetSigModalOpen && !hook.revokeModalOpen && !hook.permissionsModalOpen && <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} />}
            {/* ── Error state ──────────────────────────────────────────────── */}
            {hook.listError && !hook.listLoading && <div className="p-4 rounded-surface border border-danger-400/30 bg-danger-100 dark:bg-danger-400/10 text-(--danger-foreground) text-sm font-aumovio">{text.view.listLoadFailed}</div>}

            <div className="flex flex-col gap-4 flex-1 min-h-0">
                {/* Toolbar */}
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-aumovio-bold text-black/70 dark:text-white/70">{text.ui.adminAccounts}</span>
                        {!hook.listLoading && (
                            <Badge variant="grey" pill size="sm">
                                {hook.admins.length}
                            </Badge>
                        )}
                    </div>
                    <Button variant="primary" leftIcon={UserPlusIcon} onClick={hook.openAddModal}>
                        {text.view.addAdmin}
                    </Button>
                </div>

                {/* Table */}
                <div className="flex-1 min-h-0 flex flex-col gap-3">
                    {hook.listLoading ? (
                        <Table columns={columns} data={[]} loading loadingRows={adminPagination.pageSize} emptyText={text.view.noAdmins} stickyHeader striped compact />
                    ) : (
                        <>
                            {adminPagination.paginatedItems.map((row, i) => (
                                <span key={row.id} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)} ${TRANSITION_SMOOTH} ${HOVER_LIFT_SM} hidden`} />
                            ))}
                            <Table columns={columns} data={adminPagination.paginatedItems} loading={false} emptyText={text.view.noAdmins} stickyHeader striped compact />
                            <Pagination page={adminPagination.page} totalPages={adminPagination.totalPages} onChange={adminPagination.goToPage} pageSize={adminPagination.pageSize} pageSizeOptions={adminPageSizeOptions} onPageSizeChange={adminPagination.setPageSize} />
                        </>
                    )}
                </div>
            </div>

            {/* ──────────────────────────────────────────────────────────────
                ADD ADMIN MODAL
            ────────────────────────────────────────────────────────────── */}
            <Modal
                open={hook.addModalOpen}
                onClose={hook.closeAddModal}
                title={text.view.addAdmin}
                size={hook.addForm.selectedAccount ? "lg" : "md"}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={hook.closeAddModal} disabled={hook.actionLoading}>
                            {text.view.cancel}
                        </Button>
                        <Button variant="primary" loading={hook.actionLoading} onClick={hook.submitAddAdmin} disabled={!hook.addForm.selectedAccount}>
                            {text.view.createAdmin}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                    <AccountSearchSection
                        searchQuery={hook.searchQuery}
                        setSearchQuery={hook.setSearchQuery}
                        debouncedQuery={hook.debouncedQuery}
                        searchResults={hook.searchResults}
                        searchLoading={hook.searchLoading}
                        isDebouncing={hook.isDebouncing}
                        onSelect={hook.selectAccount}
                        onClear={() => {
                            hook.handleAddFormChange("selectedAccount", null);
                            hook.setSearchQuery("");
                        }}
                        selectedAccount={hook.addForm.selectedAccount}
                        text={text.view}
                    />

                    {hook.addForm.selectedAccount && (
                        <>
                            {/* Role */}
                            <Select label={text.view.role} options={addRoleOptions} value={hook.addForm.role} onChange={(v: Role) => hook.handleAddFormChange("role", v)} fixed />
                            {!isSuperAdmin && <p className="-mt-2 text-xs text-black/50 dark:text-white/50">{text.view.addRoleRestriction}</p>}

                            {/* Temporary password — generated and emailed by the server */}
                            <TemporaryPasswordRecipient id="addAdminOverrideEmail" emailHint={hook.addForm.selectedAccount.emailHint} needsEmail={hook.addNeedsEmail} value={hook.addForm.overrideEmail} onChange={(v) => hook.handleAddFormChange("overrideEmail", v)} text={text.components.temporaryPassword} />

                            {/* Permission flags — pre-populated with defaults, editable at creation */}
                            <hr className="border-grey-200 dark:border-grey-700" />
                            <p className="text-xs font-aumovio-bold text-black/60 dark:text-white/50 uppercase tracking-wide">{text.view.permissionFlags}</p>
                            <PermissionFlagsFieldset form={hook.addForm.flags} onToggle={hook.handleAddFlagToggle} text={text.components.permissionFlags} />
                        </>
                    )}
                </div>
            </Modal>

            {/* ──────────────────────────────────────────────────────────────
                EDIT ADMIN MODAL — role only, Super Admin only. Edit sets no password.
            ────────────────────────────────────────────────────────────── */}
            <Modal
                open={hook.editModalOpen}
                onClose={hook.closeEditModal}
                title={text.view.editAdminTitle.replace("{username}", hook.targetAdmin?.username ?? "")}
                size="md"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={hook.closeEditModal} disabled={hook.actionLoading}>
                            {text.view.cancel}
                        </Button>
                        <Button variant="primary" loading={hook.actionLoading} onClick={hook.submitEditAdmin}>
                            {text.view.saveChanges}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                    <Select label={text.view.role} options={roleOptions} value={hook.editForm.role} onChange={(v: Role) => hook.handleEditFormChange("role", v)} fixed />

                    <p className="text-xs text-black/50 dark:text-white/50">{text.view.replacePassword}</p>
                </div>
            </Modal>

            {/* ──────────────────────────────────────────────────────────────
                RESET PASSWORD CONFIRMATION MODAL
            ────────────────────────────────────────────────────────────── */}
            <Modal
                open={hook.resetPwModalOpen}
                onClose={hook.closeResetPwModal}
                title={text.view.resetPasswordTitle}
                variant="default"
                size="sm"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={hook.closeResetPwModal} disabled={hook.actionLoading}>
                            {text.view.cancel}
                        </Button>
                        <Button variant="warning" loading={hook.actionLoading} onClick={hook.confirmResetPassword}>
                            {text.view.sendNewPassword}
                        </Button>
                    </div>
                }
            >
                <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                <div className="space-y-4">
                    <p className="text-sm font-aumovio text-black/75 dark:text-white/75">
                        {text.view.resetPasswordPromptBefore}<strong>{hook.targetAdmin?.username}</strong>{text.view.resetPasswordPromptAfter}
                    </p>
                    <TemporaryPasswordRecipient id="resetPwOverrideEmail" emailHint={hook.targetAdmin?.emailHint} needsEmail={hook.resetNeedsEmail} value={hook.resetPwForm.overrideEmail} onChange={hook.handleResetPwEmailChange} text={text.components.temporaryPassword} />
                </div>
            </Modal>

            {/* ──────────────────────────────────────────────────────────────
                RESET SIGNATURE CONFIRMATION MODAL
            ────────────────────────────────────────────────────────────── */}
            <Modal
                open={hook.resetSigModalOpen}
                onClose={hook.closeResetSigModal}
                title={text.view.resetSignatureTitle}
                size="sm"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={hook.closeResetSigModal} disabled={hook.actionLoading}>
                            {text.view.cancel}
                        </Button>
                        <Button variant="accent" loading={hook.actionLoading} onClick={hook.confirmResetSignature}>
                            {text.view.recomputeSignature}
                        </Button>
                    </div>
                }
            >
                <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                <p className="text-sm font-aumovio text-black/75 dark:text-white/75">
                    {text.view.brokenSignaturePromptBefore}<strong>{hook.targetAdmin?.username}</strong>{text.view.brokenSignaturePromptAfter}
                </p>
            </Modal>

            {/* ──────────────────────────────────────────────────────────────
                REVOKE / DELETE FLOW — mandatory backup, Revoke primary,
                Delete Permanently secondary
            ────────────────────────────────────────────────────────────── */}
            <RevokeAdminModal hook={hook} text={text.components.revoke} />

            {/* ──────────────────────────────────────────────────────────────
                PERMISSIONS MODAL (SUPER_ADMIN only)
            ────────────────────────────────────────────────────────────── */}
            <Modal
                open={hook.permissionsModalOpen}
                onClose={hook.closePermissionsModal}
                title={text.view.permissionsTitle.replace("{username}", hook.targetAdmin?.username ?? "")}
                size="md"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={hook.closePermissionsModal} disabled={hook.actionLoading}>
                            {text.view.cancel}
                        </Button>
                        <Button variant="primary" loading={hook.actionLoading} onClick={hook.submitPermissions}>
                            {text.view.savePermissions}
                        </Button>
                    </div>
                }
            >
                <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                <PermissionFlagsFieldset form={hook.permissionsForm} onToggle={hook.handlePermissionToggle} showAuditTrail updatedAt={hook.targetAdmin?.updatedAt ?? null} updatedBy={hook.targetAdmin?.updatedBy ?? null} text={text.components.permissionFlags} />
            </Modal>
        </div>
    );
}

export default function AdminManagementViewWrapped({ text }: { text: SystemAdminText["adminManagement"] }) {
    return (
        <ErrorBoundary>
            <AdminManagementView text={text} />
        </ErrorBoundary>
    );
}
