!macro customInstall
  WriteRegStr SHCTX "${UNINSTALL_REGISTRY_KEY}" "Publisher" "workflowpdf.online"
  WriteRegStr SHCTX "${UNINSTALL_REGISTRY_KEY}" "URLInfoAbout" "https://workflowpdf.online"
!macroend
