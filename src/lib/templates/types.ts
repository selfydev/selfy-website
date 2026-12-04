export type TemplateKind = "print" | "digital";
/** A tab on the templates page: the two template kinds, plus the printed backdrop add-on. */
export type BrowseKind = TemplateKind | "backdrop";
export type TemplateView = "blank" | "example";
export type PrintSize = "4x6" | "6x4" | "2x6" | "2x6-h";
export type TemplateSize = PrintSize | "overlay-1x1";
export type FileFormat = "psd" | "pdf" | "ai" | "eps";
export type PhotoShape = "portrait" | "landscape" | "square";
export type EventType = "wedding" | "corporate" | "brand" | "party" | "exhibition" | "seasonal";

export interface PhotoWindow {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface DownloadFile {
  readonly format: FileFormat;
  readonly url: string;
  readonly bytes: number;
}

export interface TemplateSpec {
  readonly id: string;
  readonly code: string;
  readonly kind: TemplateKind;
  readonly view: TemplateView;
  readonly size: TemplateSize;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly dpi: 300 | 72;
  readonly safePx: number;
  readonly windows: readonly PhotoWindow[];
  readonly photoShape?: PhotoShape;
  readonly eventTypes?: readonly EventType[];
  readonly title?: string;
  readonly salsaName?: string;
  readonly preview: string;
  readonly downloads: readonly DownloadFile[];
}

export interface TemplateFilters {
  readonly kind: BrowseKind;
  readonly view: TemplateView;
  readonly size?: PrintSize;
  readonly photos?: 1 | 2 | 3 | 4;
  readonly event?: EventType;
}
