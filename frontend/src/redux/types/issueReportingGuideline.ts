export interface GuidelineItem {
  text: string;
  sub?: string[];
}

export interface GuidelineSection {
  section: string;
  intro?: string;
  items: GuidelineItem[];
}

export interface IssueReportingGuideline extends GuidelineSection {
  guideline_id: string;
  sort_order: number;
  is_active: boolean;
}

export interface CreateReportingGuidelinePayload {
  title: string;
  intro?: string;
  items: GuidelineItem[];
  sort_order?: number;
  is_active?: boolean;
}

export interface UpdateReportingGuidelinePayload {
  title?: string;
  intro?: string;
  items?: GuidelineItem[];
  sort_order?: number;
  is_active?: boolean;
}
