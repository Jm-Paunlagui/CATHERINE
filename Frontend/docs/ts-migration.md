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

- [x] `src/components/charts/AreaChart.tsx`
- [x] `src/components/charts/BarChart.tsx`
- [x] `src/components/charts/DonutChart.tsx`
- [x] `src/components/charts/HeatmapChart.tsx`
- [x] `src/components/charts/LineChart.tsx`
- [x] `src/components/charts/RadialChart.tsx`
- [x] `src/components/charts/ScatterChart.tsx`
- [x] `src/components/feedback/ApiErrorAlert.tsx`
- [x] `src/components/feedback/LoadingSpinner.tsx`
- [x] `src/components/feedback/ProfileModal.tsx`
- [x] `src/components/feedback/RequestIdTag.tsx`
- [x] `src/components/feedback/SessionWarningModal.tsx`
- [x] `src/components/forms/Checkbox.tsx`
- [x] `src/components/forms/FileInput.tsx`
- [x] `src/components/forms/FloatingLabel.tsx`
- [x] `src/components/forms/Input.tsx`
- [x] `src/components/forms/NumberInput.tsx`
- [x] `src/components/forms/PhoneInput.tsx`
- [x] `src/components/forms/Radio.tsx`
- [x] `src/components/forms/Range.tsx`
- [x] `src/components/forms/SearchInput.tsx`
- [x] `src/components/forms/Select.tsx`
- [x] `src/components/forms/Textarea.tsx`
- [x] `src/components/forms/Timepicker.tsx`
- [x] `src/components/forms/Toggle.tsx`
- [x] `src/components/layout/BottomNav.tsx`
- [x] `src/components/layout/LoadingScreen.tsx`
- [x] `src/components/layout/Navbar.tsx`
- [x] `src/components/layout/Sidebar.tsx`
- [x] `src/components/layout/SidebarHeader.tsx`
- [x] `src/components/layout/config/nav.config.tsx`
- [x] `src/components/layout/config/useNav.ts`
- [x] `src/components/shared/DocsPage/Callout.tsx`
- [x] `src/components/shared/DocsPage/CodeBlock.tsx`
- [x] `src/components/shared/DocsPage/DefRow.tsx`
- [x] `src/components/shared/DocsPage/DocShell.tsx`
- [x] `src/components/shared/DocsPage/WhereToGoNext.tsx`
- [x] `src/components/shared/DocsPage/useScrollSpy.ts`
- [x] `src/components/shared/EmailFailureModal/EmailFailureModal.tsx`
- [x] `src/components/shared/ExcelUploadStepper/ExcelStepDropzone.tsx`
- [x] `src/components/shared/ExcelUploadStepper/ExcludeRestoreButton.tsx`
- [x] `src/components/shared/ExcelUploadStepper/StepUploadComplete.tsx`
- [x] `src/components/shared/ExcelUploadStepper/excelStepperHelpers.ts`
- [x] `src/components/shared/ExcelUploadStepper/uploadOutcome.ts`
- [x] `src/components/shared/ExportButtons.tsx`
- [x] `src/components/shared/HelpAssistant/HelpAssistant.tsx`
- [x] `src/components/shared/HelpAssistant/useHelpAssistant.ts`
- [x] `src/components/shared/StatusFilterPills.tsx`
- [x] `src/components/shared/VerifyStatusBadge.tsx`
- [x] `src/components/shared/VerifyStatusSummary.tsx`
- [x] `src/components/shared/money.ts`
- [x] `src/components/shared/serverStatus/ServerStatusBanner.tsx`
- [x] `src/components/shared/serverStatus/outageRoute.ts`
- [x] `src/components/shared/serverStatus/serverLockDom.ts`
- [x] `src/components/shared/serverStatus/serverStatus.api.ts`
- [x] `src/components/shared/serverStatus/useOutageRedirect.ts`
- [x] `src/components/shared/serverStatus/useReadinessWatch.ts`
- [x] `src/components/shared/serverStatus/useServerLock.ts`
- [x] `src/components/shared/serverStatus/useServerStatus.ts`
- [x] `src/components/shared/serverStatus/useServerStatusStream.ts`
- [x] `src/components/shared/serverStatus/useServiceRecovery.ts`
- [x] `src/components/shared/systemMap/FlowPanel.tsx`
- [x] `src/components/shared/systemMap/NodeDetails.tsx`
- [x] `src/components/shared/systemMap/SystemMapCanvas.tsx`
- [x] `src/components/shared/systemMap/SystemMapView.tsx`
- [x] `src/components/shared/systemMap/systemMapLayout.ts`
- [x] `src/components/shared/systemMap/systemMapTones.ts`
- [x] `src/components/shared/systemMap/useSystemMap.ts`
- [x] `src/components/shared/verifyStatus.ts`
- [x] `src/components/ui/Accordion.tsx`
- [x] `src/components/ui/Alert.tsx`
- [x] `src/components/ui/Avatar.tsx`
- [x] `src/components/ui/Badge.tsx`
- [x] `src/components/ui/Banner.tsx`
- [x] `src/components/ui/Breadcrumb.tsx`
- [x] `src/components/ui/Button.tsx`
- [x] `src/components/ui/ButtonGroup.tsx`
- [x] `src/components/ui/Card.tsx`
- [x] `src/components/ui/Carousel.tsx`
- [x] `src/components/ui/ChatBubble.tsx`
- [x] `src/components/ui/Clipboard.tsx`
- [x] `src/components/ui/ColorPicker.tsx`
- [x] `src/components/ui/Datepicker.tsx`
- [x] `src/components/ui/DeviceMockup.tsx`
- [x] `src/components/ui/Drawer.tsx`
- [x] `src/components/ui/Dropdown.tsx`
- [x] `src/components/ui/Gallery.tsx`
- [x] `src/components/ui/Indicator.tsx`
- [x] `src/components/ui/Jumbotron.tsx`
- [x] `src/components/ui/KBD.tsx`
- [x] `src/components/ui/ListGroup.tsx`
- [x] `src/components/ui/Logo.tsx`
- [x] `src/components/ui/Modal.tsx`
- [x] `src/components/ui/Pagination.tsx`
- [x] `src/components/ui/Popover.tsx`
- [x] `src/components/ui/Progress.tsx`
- [x] `src/components/ui/QRCode.tsx`
- [x] `src/components/ui/Rating.tsx`
- [x] `src/components/ui/SearchBar.tsx`
- [x] `src/components/ui/Skeleton.tsx`
- [x] `src/components/ui/SpeedDial.tsx`
- [x] `src/components/ui/Spinner.tsx`
- [x] `src/components/ui/Stepper.tsx`
- [x] `src/components/ui/Table.tsx`
- [x] `src/components/ui/Tabs.tsx`
- [x] `src/components/ui/ThemeToggle.tsx`
- [x] `src/components/ui/Timeline.tsx`
- [x] `src/components/ui/Tooltip.tsx`
- [x] `src/components/ui/VersionBadge.tsx`
- [x] `src/components/ui/qr/qrGeometry.ts`
- [x] `src/components/ui/toast.utils.ts`
- [x] `src/components/ui/typography/Blockquote.tsx`
- [x] `src/components/ui/typography/Divider.tsx`
- [x] `src/components/ui/typography/Heading.tsx`
- [x] `src/components/ui/typography/Image.tsx`
- [x] `src/components/ui/typography/Link.tsx`
- [x] `src/components/ui/typography/List.tsx`
- [x] `src/components/ui/typography/Paragraph.tsx`
- [x] `src/components/ui/typography/Text.tsx`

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

- [x] `src/features/auth/ChangePassword.view.tsx`
- [x] `src/features/auth/Login.view.tsx`
- [x] `src/features/auth/auth.api.ts`
- [x] `src/features/auth/auth.hook.ts`
- [x] `src/features/auth/changePassword.api.ts`
- [x] `src/features/auth/changePassword.hook.ts`
- [x] `src/features/auth/roleRedirect.ts`
- [x] `src/features/dashboard/Dashboard.view.tsx`
- [x] `src/features/dashboard/dashboard.hook.ts`
- [x] `src/features/home/Home.view.tsx`
- [x] `src/features/home/components/ArchitectureSection.tsx`
- [x] `src/features/home/components/AttackDemoCard.tsx`
- [x] `src/features/home/components/BenchmarksSection.tsx`
- [x] `src/features/home/components/CybersecuritySection.tsx`
- [x] `src/features/home/components/DefenseLayerCard.tsx`
- [x] `src/features/home/components/FaqSection.tsx`
- [x] `src/features/home/components/HeroSection.tsx`
- [x] `src/features/home/components/IntroductionSection.tsx`
- [x] `src/features/home/components/LiveDemoPanel.tsx`
- [x] `src/features/home/components/RoadmapSection.tsx`
- [x] `src/features/home/components/SecurityDemoSection.tsx`
- [x] `src/features/home/components/StatCard.tsx`
- [x] `src/features/home/components/TechStackSection.tsx`
- [x] `src/features/home/securityDemo.api.ts`
- [x] `src/features/home/securityDemo.hook.ts`
- [x] `src/features/other/corssetup/CORSSetup.view.tsx`
- [x] `src/features/other/databaseconnection/DatabaseConnection.view.tsx`
- [x] `src/features/other/gettingstarted/GettingStarted.view.tsx`
- [x] `src/features/other/miraorm/MiraOrm.view.tsx`
- [x] `src/features/other/money/Money.view.tsx`
- [x] `src/features/personalize/PersonalizeModal.tsx`
- [x] `src/features/personalize/personalize.palettes.ts`
- [x] `src/features/support/architecture/architecture.hook.ts`
- [x] `src/features/support/changelog/Changelog.view.tsx`
- [x] `src/features/support/changelog/changelog.api.ts`
- [x] `src/features/support/changelog/changelog.hook.ts`
- [x] `src/features/support/changelog/components/ChangelogForm.tsx`
- [x] `src/features/support/changelog/components/DateJourneyNav.tsx`
- [x] `src/features/support/changelog/components/DateJourneyPanel.tsx`
- [x] `src/features/support/changelog/components/ReleaseControl.tsx`
- [x] `src/features/support/changelog/components/shared/ChangelogBadges.tsx`
- [x] `src/features/support/changelog/components/shared/changelogMeta.ts`
- [x] `src/features/support/devdocs/DevDocs.view.tsx`
- [x] `src/features/support/devdocs/components/DocIndexNav.tsx`
- [x] `src/features/support/devdocs/components/MarkdownDoc.tsx`
- [x] `src/features/support/devdocs/components/MermaidBlock.tsx`
- [x] `src/features/support/devdocs/devdocs.api.ts`
- [x] `src/features/support/devdocs/devdocs.hook.ts`
- [x] `src/features/support/devdocs/devdocsToc.ts`
- [x] `src/features/support/help/components/HelpArticleCard.tsx`
- [x] `src/features/support/help/components/HelpArticlePanel.tsx`
- [x] `src/features/support/help/components/HelpCategoryNav.tsx`
- [x] `src/features/support/help/components/HelpFormula.tsx`
- [x] `src/features/support/help/help.hook.ts`
- [x] `src/features/support/help/helpSearch.ts`
- [x] `src/features/support/help/helpTelemetry.ts`
- [x] `src/features/support/runtime/runtime.hook.ts`
- [x] `src/features/systemadmin/adminmanagement/AdminManagement.view.tsx`
- [x] `src/features/systemadmin/adminmanagement/adminmanagement.api.ts`
- [x] `src/features/systemadmin/adminmanagement/adminmanagement.hook.ts`
- [x] `src/features/systemadmin/adminmanagement/components/PermissionCluster.tsx`
- [x] `src/features/systemadmin/adminmanagement/components/PermissionFlagsFieldset.tsx`
- [x] `src/features/systemadmin/adminmanagement/components/RevokeAdminModal.tsx`
- [x] `src/features/systemadmin/adminmanagement/components/TempPasswordBadge.tsx`
- [x] `src/features/systemadmin/adminmanagement/components/TemporaryPasswordRecipient.tsx`
- [x] `src/features/systemadmin/datapurge/DataPurge.view.tsx`
- [x] `src/features/systemadmin/datapurge/components/BackupChainBadge.tsx`
- [x] `src/features/systemadmin/datapurge/components/BackupPanel.tsx`
- [x] `src/features/systemadmin/datapurge/components/FidelityNoticePanel.tsx`
- [x] `src/features/systemadmin/datapurge/components/PurgeReportPanel.tsx`
- [x] `src/features/systemadmin/datapurge/components/PurgeScopeSelector.tsx`
- [x] `src/features/systemadmin/datapurge/components/PurgeStepperModal.tsx`
- [x] `src/features/systemadmin/datapurge/components/RestorePanel.tsx`
- [x] `src/features/systemadmin/datapurge/components/TamperedRestoreAlert.tsx`
- [x] `src/features/systemadmin/datapurge/components/shared/purgeGroupMeta.ts`
- [x] `src/features/systemadmin/datapurge/datapurge.api.ts`
- [x] `src/features/systemadmin/datapurge/datapurge.hook.ts`
- [x] `src/features/systemadmin/integrity/IntegrityCenter.view.tsx`
- [x] `src/features/systemadmin/integrity/components/IntegrityTablePanel.tsx`
- [x] `src/features/systemadmin/integrity/components/ScopeFilters.tsx`
- [x] `src/features/systemadmin/integrity/components/shared/IntegrityBadge.tsx`
- [x] `src/features/systemadmin/integrity/components/shared/integrityColumns.tsx`
- [x] `src/features/systemadmin/integrity/integrity.api.ts`
- [x] `src/features/systemadmin/integrity/integrity.hook.ts`
- [x] `src/features/systemadmin/logsmanagement/LogsManagement.view.tsx`
- [x] `src/features/systemadmin/logsmanagement/archiveReader.hook.ts`
- [x] `src/features/systemadmin/logsmanagement/components/ArchiveReaderTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/AuditLogTable.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/AuditLogsPageTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/AuditStatsRow.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/DeleteLoggingTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/DependenciesTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/FrontendVitalsTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/MetricsPageTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/OverviewPageTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/RequestLogsModal.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/SystemLogsTab.tsx`
- [x] `src/features/systemadmin/logsmanagement/components/TrafficChartsSection.tsx`
- [x] `src/features/systemadmin/logsmanagement/logmanagement.hook.ts`
- [x] `src/features/systemadmin/logsmanagement/logsmanagement.api.ts`
- [x] `src/features/systemadmin/metrics/components/AckAlertModal.tsx`
- [x] `src/features/systemadmin/metrics/components/AlertHistoryTab.tsx`
- [x] `src/features/systemadmin/metrics/components/AlertsTab.tsx`
- [x] `src/features/systemadmin/metrics/components/HealthTab.tsx`
- [x] `src/features/systemadmin/metrics/components/NotificationStatusPanel.tsx`
- [x] `src/features/systemadmin/metrics/components/RedMetricsTab.tsx`
- [x] `src/features/systemadmin/metrics/components/SystemTab.tsx`
- [x] `src/features/systemadmin/metrics/metrics.api.ts`
- [x] `src/features/systemadmin/metrics/metrics.hook.ts`
- [x] `src/features/systemadmin/metrics/metricsStyles.ts`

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

- [x] `src/views/coming-soon/ComingSoon.tsx`
- [x] `src/views/errors/ClientErrorResponses.tsx`
- [x] `src/views/errors/components/ServiceStatusPanel.tsx`
- [x] `src/views/errors/serviceStatus.copy.ts`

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
