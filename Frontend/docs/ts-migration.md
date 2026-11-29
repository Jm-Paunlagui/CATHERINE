# TypeScript migration tracker

Every `.js`/`.jsx` file is now `.ts`/`.tsx` and `tsconfig.json` is **`strict: true`** (plus
`noUncheckedIndexedAccess`). Files that do not yet pass strict carry this first line:

```ts
// @ts-nocheck — TS-MIGRATION: legacy file, not yet strictly typed. Remove this line when typed (docs/ts-migration.md).
```

## How to type a file

1. Delete the marker line.
2. `bun run typecheck` — fix the errors in that file with real types (`unknown` + narrowing
   before `any`; props get an `interface`, not PropTypes).
3. `bun run test` and `bun run lint` stay green.
4. Tick it off below (or regenerate the list with the command at the bottom).

Work feature-by-feature: a feature's `.api.ts` → `.hook.ts` → `.view.tsx` → `components/`.

## Already strict (no marker)

The new Next.js / i18n layer is strict from day one: `src/app/**`, `src/i18n/**`,
`src/lib/navigation/**`, `src/types/**`, `AppShell`, `ProtectedRoute`, `ErrorBoundary`,
`AuthMiddleware`, `LocaleSwitcher`, `utils/retryAfter`, `utils/lastLocation`, plus every
legacy file that already passed strict unchanged.

## Remaining

### e2e/button-contrast.spec.ts

- [ ] `e2e/button-contrast.spec.ts`

### e2e/focus-contrast.spec.ts

- [ ] `e2e/focus-contrast.spec.ts`

### e2e/server-lock-redirect.spec.ts

- [ ] `e2e/server-lock-redirect.spec.ts`

### e2e/smart-home.spec.ts

- [ ] `e2e/smart-home.spec.ts`

### src/assets

- [x] `src/assets/styles/pre-set-styles.ts`

### src/components

- [ ] `src/components/charts/AreaChart.tsx`
- [ ] `src/components/charts/BarChart.tsx`
- [ ] `src/components/charts/DonutChart.tsx`
- [ ] `src/components/charts/HeatmapChart.tsx`
- [ ] `src/components/charts/LineChart.tsx`
- [ ] `src/components/charts/RadialChart.tsx`
- [ ] `src/components/charts/ScatterChart.tsx`
- [ ] `src/components/feedback/ApiErrorAlert.tsx`
- [ ] `src/components/feedback/LoadingSpinner.tsx`
- [ ] `src/components/feedback/ProfileModal.tsx`
- [ ] `src/components/feedback/RequestIdTag.tsx`
- [ ] `src/components/feedback/SessionWarningModal.tsx`
- [ ] `src/components/forms/Checkbox.tsx`
- [ ] `src/components/forms/FileInput.tsx`
- [ ] `src/components/forms/FloatingLabel.tsx`
- [ ] `src/components/forms/Input.tsx`
- [ ] `src/components/forms/NumberInput.tsx`
- [ ] `src/components/forms/PhoneInput.tsx`
- [ ] `src/components/forms/Radio.tsx`
- [ ] `src/components/forms/Range.tsx`
- [ ] `src/components/forms/SearchInput.tsx`
- [ ] `src/components/forms/Select.tsx`
- [ ] `src/components/forms/Textarea.tsx`
- [ ] `src/components/forms/Timepicker.tsx`
- [ ] `src/components/forms/Toggle.tsx`
- [ ] `src/components/layout/BottomNav.tsx`
- [ ] `src/components/layout/LoadingScreen.tsx`
- [ ] `src/components/layout/Navbar.tsx`
- [ ] `src/components/layout/Sidebar.tsx`
- [ ] `src/components/layout/SidebarHeader.tsx`
- [ ] `src/components/layout/config/nav.config.tsx`
- [ ] `src/components/layout/config/useNav.ts`
- [ ] `src/components/shared/DocsPage/Callout.tsx`
- [ ] `src/components/shared/DocsPage/CodeBlock.tsx`
- [ ] `src/components/shared/DocsPage/DefRow.tsx`
- [ ] `src/components/shared/DocsPage/DocShell.tsx`
- [ ] `src/components/shared/DocsPage/WhereToGoNext.tsx`
- [ ] `src/components/shared/DocsPage/useScrollSpy.ts`
- [ ] `src/components/shared/EmailFailureModal/EmailFailureModal.tsx`
- [ ] `src/components/shared/ExcelUploadStepper/ExcelStepDropzone.tsx`
- [ ] `src/components/shared/ExcelUploadStepper/ExcludeRestoreButton.tsx`
- [ ] `src/components/shared/ExcelUploadStepper/StepUploadComplete.tsx`
- [ ] `src/components/shared/ExcelUploadStepper/excelStepperHelpers.ts`
- [ ] `src/components/shared/ExcelUploadStepper/uploadOutcome.ts`
- [ ] `src/components/shared/ExportButtons.tsx`
- [ ] `src/components/shared/HelpAssistant/HelpAssistant.tsx`
- [ ] `src/components/shared/HelpAssistant/useHelpAssistant.ts`
- [ ] `src/components/shared/StatusFilterPills.tsx`
- [ ] `src/components/shared/VerifyStatusBadge.tsx`
- [ ] `src/components/shared/VerifyStatusSummary.tsx`
- [ ] `src/components/shared/money.ts`
- [ ] `src/components/shared/serverStatus/ServerStatusBanner.tsx`
- [ ] `src/components/shared/serverStatus/outageRoute.ts`
- [ ] `src/components/shared/serverStatus/serverLockDom.ts`
- [ ] `src/components/shared/serverStatus/serverStatus.api.ts`
- [ ] `src/components/shared/serverStatus/useOutageRedirect.ts`
- [ ] `src/components/shared/serverStatus/useReadinessWatch.ts`
- [ ] `src/components/shared/serverStatus/useServerLock.ts`
- [ ] `src/components/shared/serverStatus/useServerStatus.ts`
- [ ] `src/components/shared/serverStatus/useServerStatusStream.ts`
- [ ] `src/components/shared/serverStatus/useServiceRecovery.ts`
- [ ] `src/components/shared/systemMap/FlowPanel.tsx`
- [ ] `src/components/shared/systemMap/NodeDetails.tsx`
- [ ] `src/components/shared/systemMap/SystemMapCanvas.tsx`
- [ ] `src/components/shared/systemMap/SystemMapView.tsx`
- [ ] `src/components/shared/systemMap/systemMapLayout.ts`
- [ ] `src/components/shared/systemMap/systemMapTones.ts`
- [ ] `src/components/shared/systemMap/useSystemMap.ts`
- [ ] `src/components/shared/verifyStatus.ts`
- [ ] `src/components/ui/Accordion.tsx`
- [ ] `src/components/ui/Alert.tsx`
- [ ] `src/components/ui/Avatar.tsx`
- [ ] `src/components/ui/Badge.tsx`
- [ ] `src/components/ui/Banner.tsx`
- [ ] `src/components/ui/Breadcrumb.tsx`
- [ ] `src/components/ui/Button.tsx`
- [ ] `src/components/ui/ButtonGroup.tsx`
- [ ] `src/components/ui/Card.tsx`
- [ ] `src/components/ui/Carousel.tsx`
- [ ] `src/components/ui/ChatBubble.tsx`
- [ ] `src/components/ui/Clipboard.tsx`
- [ ] `src/components/ui/ColorPicker.tsx`
- [ ] `src/components/ui/Datepicker.tsx`
- [ ] `src/components/ui/DeviceMockup.tsx`
- [ ] `src/components/ui/Drawer.tsx`
- [ ] `src/components/ui/Dropdown.tsx`
- [ ] `src/components/ui/Gallery.tsx`
- [ ] `src/components/ui/Indicator.tsx`
- [ ] `src/components/ui/Jumbotron.tsx`
- [ ] `src/components/ui/KBD.tsx`
- [ ] `src/components/ui/ListGroup.tsx`
- [ ] `src/components/ui/Logo.tsx`
- [ ] `src/components/ui/Modal.tsx`
- [ ] `src/components/ui/Pagination.tsx`
- [ ] `src/components/ui/Popover.tsx`
- [ ] `src/components/ui/Progress.tsx`
- [ ] `src/components/ui/QRCode.tsx`
- [ ] `src/components/ui/Rating.tsx`
- [ ] `src/components/ui/SearchBar.tsx`
- [ ] `src/components/ui/Skeleton.tsx`
- [ ] `src/components/ui/SpeedDial.tsx`
- [ ] `src/components/ui/Spinner.tsx`
- [ ] `src/components/ui/Stepper.tsx`
- [ ] `src/components/ui/Table.tsx`
- [ ] `src/components/ui/Tabs.tsx`
- [ ] `src/components/ui/ThemeToggle.tsx`
- [ ] `src/components/ui/Timeline.tsx`
- [ ] `src/components/ui/Tooltip.tsx`
- [ ] `src/components/ui/VersionBadge.tsx`
- [ ] `src/components/ui/qr/qrGeometry.ts`
- [ ] `src/components/ui/toast.utils.ts`
- [ ] `src/components/ui/typography/Blockquote.tsx`
- [ ] `src/components/ui/typography/Divider.tsx`
- [ ] `src/components/ui/typography/Heading.tsx`
- [ ] `src/components/ui/typography/Image.tsx`
- [ ] `src/components/ui/typography/Link.tsx`
- [ ] `src/components/ui/typography/List.tsx`
- [ ] `src/components/ui/typography/Paragraph.tsx`
- [ ] `src/components/ui/typography/Text.tsx`

### src/config

- [x] `src/config/appVersion.ts`

### src/constants

- [x] `src/constants/currencies.ts`
- [x] `src/constants/httpStatus.ts`

### src/contexts

- [x] `src/contexts/layout/LayoutContext.tsx`
- [x] `src/contexts/security/CsrfContext.tsx`
- [x] `src/contexts/theme/ThemeContext.tsx`
- [x] `src/contexts/version/VersionContext.tsx`

### src/features

- [ ] `src/features/auth/ChangePassword.view.tsx`
- [ ] `src/features/auth/Login.view.tsx`
- [ ] `src/features/auth/auth.api.ts`
- [ ] `src/features/auth/auth.hook.ts`
- [ ] `src/features/auth/changePassword.api.ts`
- [ ] `src/features/auth/changePassword.hook.ts`
- [ ] `src/features/auth/roleRedirect.ts`
- [ ] `src/features/dashboard/Dashboard.view.tsx`
- [ ] `src/features/dashboard/dashboard.hook.ts`
- [ ] `src/features/home/Home.view.tsx`
- [ ] `src/features/home/components/ArchitectureSection.tsx`
- [ ] `src/features/home/components/AttackDemoCard.tsx`
- [ ] `src/features/home/components/BenchmarksSection.tsx`
- [ ] `src/features/home/components/CybersecuritySection.tsx`
- [ ] `src/features/home/components/DefenseLayerCard.tsx`
- [ ] `src/features/home/components/FaqSection.tsx`
- [ ] `src/features/home/components/HeroSection.tsx`
- [ ] `src/features/home/components/IntroductionSection.tsx`
- [ ] `src/features/home/components/LiveDemoPanel.tsx`
- [ ] `src/features/home/components/RoadmapSection.tsx`
- [ ] `src/features/home/components/SecurityDemoSection.tsx`
- [ ] `src/features/home/components/StatCard.tsx`
- [ ] `src/features/home/components/TechStackSection.tsx`
- [ ] `src/features/home/securityDemo.api.ts`
- [ ] `src/features/home/securityDemo.hook.ts`
- [ ] `src/features/other/corssetup/CORSSetup.view.tsx`
- [ ] `src/features/other/databaseconnection/DatabaseConnection.view.tsx`
- [ ] `src/features/other/gettingstarted/GettingStarted.view.tsx`
- [ ] `src/features/other/miraorm/MiraOrm.view.tsx`
- [ ] `src/features/other/money/Money.view.tsx`
- [ ] `src/features/personalize/PersonalizeModal.tsx`
- [ ] `src/features/personalize/personalize.palettes.ts`
- [ ] `src/features/support/architecture/architecture.hook.ts`
- [ ] `src/features/support/changelog/Changelog.view.tsx`
- [ ] `src/features/support/changelog/changelog.api.ts`
- [ ] `src/features/support/changelog/changelog.hook.ts`
- [ ] `src/features/support/changelog/components/ChangelogForm.tsx`
- [ ] `src/features/support/changelog/components/DateJourneyNav.tsx`
- [ ] `src/features/support/changelog/components/DateJourneyPanel.tsx`
- [ ] `src/features/support/changelog/components/ReleaseControl.tsx`
- [ ] `src/features/support/changelog/components/shared/ChangelogBadges.tsx`
- [ ] `src/features/support/changelog/components/shared/changelogMeta.ts`
- [ ] `src/features/support/devdocs/DevDocs.view.tsx`
- [ ] `src/features/support/devdocs/components/DocIndexNav.tsx`
- [ ] `src/features/support/devdocs/components/MarkdownDoc.tsx`
- [ ] `src/features/support/devdocs/components/MermaidBlock.tsx`
- [ ] `src/features/support/devdocs/devdocs.api.ts`
- [ ] `src/features/support/devdocs/devdocs.hook.ts`
- [ ] `src/features/support/devdocs/devdocsToc.ts`
- [ ] `src/features/support/help/components/HelpArticleCard.tsx`
- [ ] `src/features/support/help/components/HelpArticlePanel.tsx`
- [ ] `src/features/support/help/components/HelpCategoryNav.tsx`
- [ ] `src/features/support/help/components/HelpFormula.tsx`
- [ ] `src/features/support/help/help.hook.ts`
- [ ] `src/features/support/help/helpSearch.ts`
- [ ] `src/features/support/help/helpTelemetry.ts`
- [ ] `src/features/support/runtime/runtime.hook.ts`
- [ ] `src/features/systemadmin/adminmanagement/AdminManagement.view.tsx`
- [ ] `src/features/systemadmin/adminmanagement/adminmanagement.api.ts`
- [ ] `src/features/systemadmin/adminmanagement/adminmanagement.hook.ts`
- [ ] `src/features/systemadmin/adminmanagement/components/PermissionCluster.tsx`
- [ ] `src/features/systemadmin/adminmanagement/components/PermissionFlagsFieldset.tsx`
- [ ] `src/features/systemadmin/adminmanagement/components/RevokeAdminModal.tsx`
- [ ] `src/features/systemadmin/adminmanagement/components/TempPasswordBadge.tsx`
- [ ] `src/features/systemadmin/adminmanagement/components/TemporaryPasswordRecipient.tsx`
- [ ] `src/features/systemadmin/datapurge/DataPurge.view.tsx`
- [ ] `src/features/systemadmin/datapurge/components/BackupChainBadge.tsx`
- [ ] `src/features/systemadmin/datapurge/components/BackupPanel.tsx`
- [ ] `src/features/systemadmin/datapurge/components/FidelityNoticePanel.tsx`
- [ ] `src/features/systemadmin/datapurge/components/PurgeReportPanel.tsx`
- [ ] `src/features/systemadmin/datapurge/components/PurgeScopeSelector.tsx`
- [ ] `src/features/systemadmin/datapurge/components/PurgeStepperModal.tsx`
- [ ] `src/features/systemadmin/datapurge/components/RestorePanel.tsx`
- [ ] `src/features/systemadmin/datapurge/components/TamperedRestoreAlert.tsx`
- [ ] `src/features/systemadmin/datapurge/components/shared/purgeGroupMeta.ts`
- [ ] `src/features/systemadmin/datapurge/datapurge.api.ts`
- [ ] `src/features/systemadmin/datapurge/datapurge.hook.ts`
- [ ] `src/features/systemadmin/integrity/IntegrityCenter.view.tsx`
- [ ] `src/features/systemadmin/integrity/components/IntegrityTablePanel.tsx`
- [ ] `src/features/systemadmin/integrity/components/ScopeFilters.tsx`
- [ ] `src/features/systemadmin/integrity/components/shared/IntegrityBadge.tsx`
- [ ] `src/features/systemadmin/integrity/components/shared/integrityColumns.tsx`
- [ ] `src/features/systemadmin/integrity/integrity.api.ts`
- [ ] `src/features/systemadmin/integrity/integrity.hook.ts`
- [ ] `src/features/systemadmin/logsmanagement/LogsManagement.view.tsx`
- [ ] `src/features/systemadmin/logsmanagement/archiveReader.hook.ts`
- [ ] `src/features/systemadmin/logsmanagement/components/ArchiveReaderTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/AuditLogTable.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/AuditLogsPageTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/AuditStatsRow.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/DeleteLoggingTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/DependenciesTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/FrontendVitalsTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/MetricsPageTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/OverviewPageTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/RequestLogsModal.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/SystemLogsTab.tsx`
- [ ] `src/features/systemadmin/logsmanagement/components/TrafficChartsSection.tsx`
- [ ] `src/features/systemadmin/logsmanagement/logmanagement.hook.ts`
- [ ] `src/features/systemadmin/logsmanagement/logsmanagement.api.ts`
- [ ] `src/features/systemadmin/metrics/components/AckAlertModal.tsx`
- [ ] `src/features/systemadmin/metrics/components/AlertHistoryTab.tsx`
- [ ] `src/features/systemadmin/metrics/components/AlertsTab.tsx`
- [ ] `src/features/systemadmin/metrics/components/HealthTab.tsx`
- [ ] `src/features/systemadmin/metrics/components/NotificationStatusPanel.tsx`
- [ ] `src/features/systemadmin/metrics/components/RedMetricsTab.tsx`
- [ ] `src/features/systemadmin/metrics/components/SystemTab.tsx`
- [ ] `src/features/systemadmin/metrics/metrics.api.ts`
- [ ] `src/features/systemadmin/metrics/metrics.hook.ts`
- [ ] `src/features/systemadmin/metrics/metricsStyles.ts`

### src/hooks

- [x] `src/hooks/useDebounce.ts`
- [x] `src/hooks/useDocumentTitle.ts`
- [x] `src/hooks/useExportAccess.ts`
- [x] `src/hooks/useLiveStream.ts`
- [x] `src/hooks/usePagination.ts`
- [x] `src/hooks/useRequest.ts`
- [x] `src/hooks/useScrollportHeightVar.ts`
- [x] `src/hooks/useSessionWarning.ts`

### src/lib

- [x] `src/lib/http/HttpClient.ts`
- [x] `src/lib/security/CsrfMiddleware.ts`

### src/utils

- [x] `src/utils/clientLogger.ts`
- [x] `src/utils/clipboard.ts`
- [x] `src/utils/emailDeliveryFailure.ts`
- [x] `src/utils/excelUtils.ts`
- [x] `src/utils/formatters.ts`
- [x] `src/utils/frontendMetrics.ts`
- [x] `src/utils/pagination.ts`
- [x] `src/utils/returnTo.ts`
- [x] `src/utils/serverStatus.ts`
- [x] `src/utils/smartHome.ts`
- [x] `src/utils/storage.ts`
- [x] `src/utils/validators.ts`
- [x] `src/utils/webVitals.ts`

### src/views

- [ ] `src/views/coming-soon/ComingSoon.tsx`
- [ ] `src/views/errors/ClientErrorResponses.tsx`
- [ ] `src/views/errors/components/ServiceStatusPanel.tsx`
- [ ] `src/views/errors/serviceStatus.copy.ts`

### test/chaos

- [ ] `test/chaos/csrf-refresh-failure.test.tsx`
- [ ] `test/chaos/malformed-response-body.test.tsx`
- [ ] `test/chaos/network-failure-contained.test.tsx`

### test/helpers

- [ ] `test/helpers/auth.ts`
- [ ] `test/helpers/fixtures/contract.ts`
- [ ] `test/helpers/msw/api.ts`
- [ ] `test/helpers/msw/handlers/changelog.handlers.ts`
- [ ] `test/helpers/routeViewStub.tsx`

### test/integration

- [ ] `test/integration/auth-login-flow.test.tsx`
- [ ] `test/integration/changelog-httpclient.test.tsx`
- [ ] `test/integration/shared/errorPageServerStatus.matrix.test.tsx`
- [ ] `test/integration/shared/serverLockGuard.test.tsx`
- [ ] `test/integration/support-help/help-center.test.tsx`

### test/performance

- [ ] `test/performance/client-logger-no-fanout.test.tsx`
- [ ] `test/performance/csrf-retry-bounded.test.tsx`
- [ ] `test/performance/csrf-token-coalescing.test.tsx`
- [ ] `test/performance/smartHome.perf.test.tsx`

### test/reliability

- [ ] `test/reliability/csrf-retry.test.tsx`
- [ ] `test/reliability/error-boundary.test.tsx`
- [ ] `test/reliability/serverLock-reliability.test.tsx`
- [ ] `test/reliability/session-expiry.test.tsx`

### test/security

- [ ] `test/security/csrf-injection-invariants.test.tsx`
- [ ] `test/security/error-disclosure-invariants.test.tsx`

### test/unit

- [ ] `test/unit/app/appRouteTable.test.tsx`
- [ ] `test/unit/components/avatar.test.tsx`
- [ ] `test/unit/components/button.test.tsx`
- [ ] `test/unit/components/helpAssistantRouteGating.test.tsx`
- [ ] `test/unit/components/helpAssistantSearch.test.tsx`
- [ ] `test/unit/components/helpCenterSearch.test.tsx`
- [ ] `test/unit/components/helpFormulaSplitSentences.test.tsx`
- [ ] `test/unit/components/helpRoleGating.test.tsx`
- [ ] `test/unit/components/helpSearch.test.ts`
- [ ] `test/unit/components/helpTelemetry.test.ts`
- [ ] `test/unit/components/input.test.tsx`
- [ ] `test/unit/components/lockExemptClose.test.tsx`
- [ ] `test/unit/components/modal.extra.test.tsx`
- [ ] `test/unit/components/modal.focus.test.tsx`
- [ ] `test/unit/components/modal.review.test.tsx`
- [ ] `test/unit/components/modal.test.tsx`
- [ ] `test/unit/components/pagination.test.tsx`
- [ ] `test/unit/components/select.test.tsx`
- [ ] `test/unit/components/serverLockDom.review.test.ts`
- [ ] `test/unit/components/serverLockDom.test.ts`
- [ ] `test/unit/components/serverStatusBanner.test.tsx`
- [ ] `test/unit/components/themeToggle.lockExempt.test.tsx`
- [ ] `test/unit/components/useServerLock.test.tsx`
- [ ] `test/unit/components/useServiceRecovery.autoContinue.test.tsx`
- [ ] `test/unit/components/useServiceRecovery.test.tsx`
- [ ] `test/unit/constants/httpStatus.test.ts`
- [ ] `test/unit/contexts/CsrfContext.test.tsx`
- [ ] `test/unit/feedback/apiErrorMapping.test.tsx`
- [ ] `test/unit/middleware/httpClientStatusHandling.test.ts`
- [ ] `test/unit/money.test.ts`
- [ ] `test/unit/utils/serverStatus.test.ts`
- [ ] `test/unit/views/clientErrorResponses.test.tsx`
- [ ] `test/unit/views/serviceUnavailable.recovery.test.tsx`
- [ ] `test/unit/views/useErrorOverrides.test.tsx`

---

Regenerate the remaining list:

```sh
grep -rl "@ts-nocheck — TS-MIGRATION" src test e2e | sort
```
