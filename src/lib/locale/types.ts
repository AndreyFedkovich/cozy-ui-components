export type CozyLocale = "en-US" | "ru-RU";

export type CozyUIMessages = {
  common: {
    cancel: string;
    add: string;
    save: string;
    delete: string;
    close: string;
    back: string;
    next: string;
    emptyDash: string;
  };
  empty: {
    title: string;
  };
  dialogSelect: {
    title: string;
    searchPlaceholder: string;
    selectButtonText: string;
    closeButtonText: string;
    manualButtonText: string;
    clearAria: string;
    nothingFound: string;
    tryDifferentQuery: string;
    pageOf: (page: number, totalPages?: number) => string;
    columnFullName: string;
    columnBirthDate: string;
  };
  treeDialogSelect: {
    title: string;
    searchPlaceholder: string;
    selectButtonText: string;
    closeButtonText: string;
    confirmButtonText: string;
    manualButtonText: string;
    clearAria: string;
    expand: string;
    collapse: string;
    nothingFound: string;
    tryDifferentQuery: string;
  };
  approvalRoute: {
    title: string;
    eyebrow: string;
    addStage: string;
    addLevel: string;
    removeLevel: string;
    removeStage: string;
    removeApprover: string;
    addApproverTitle: string;
    addApproverSearchPlaceholder: string;
    emptyApprover: string;
    rejectReasonPrefix: string;
    newLevelTitle: string;
    newLevelPlaceholder: string;
    newStageTitle: string;
    newStagePlaceholder: string;
    cancel: string;
    submitAdd: string;
  };
  commentFeed: {
    title: string;
    eyebrow: string;
    placeholder: string;
    placeholderShort: string;
    emptyTitle: string;
    emptySubtitle: string;
    delete: string;
    cancel: string;
    save: string;
    send: string;
    publish: string;
    reply: string;
    edit: string;
    removeRecipientAria: string;
    removeAttachmentAria: string;
    uploading: string;
    attachFile: string;
    recipients: string;
    recipientsCount: (n: number) => string;
    addRecipientTitle: string;
    searchEmployee: string;
    deleteAttachmentTitle: string;
    deleteAttachmentMessage: (name: string) => string;
    commentDeleted: string;
    editedTag: (date: string) => string;
    notified: string;
    hideReplies: string;
    showReplies: (n: number) => string;
    replyTo: (name: string) => string;
    deleteCommentTitle: string;
    deleteCommentMessage: string;
    showPrevious: (n: number) => string;
  };
  fieldLabel: {
    helpAria: string;
  };
  carousel: {
    prev: string;
    next: string;
    goToSlide: (n: number) => string;
  };
  sideNav: {
    expand: string;
    collapse: string;
  };
  calendar: {
    placeholder: string;
  };
  stepper: {
    step: (n: number) => string;
  };
  detailView: {
    copyAria: string;
  };
  copyText: {
    copied: string;
  };
};

export type DeepPartialMessages = {
  [K in keyof CozyUIMessages]?: {
    [P in keyof CozyUIMessages[K]]?: CozyUIMessages[K][P];
  };
};
