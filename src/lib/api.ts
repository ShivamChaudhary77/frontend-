export interface HealthResponse {
  lastSyncedAt: string | null;
  lastSyncStatus: 'pending' | 'ok' | 'failed';
  lastSyncAttemptAt: string | null;
  isSyncing: boolean;
  totalRecords: number;
  unmappedStatusCount: number;
  futureDatedRecordCount: number;
}

export interface PublicLead {
  leadId: number;
  effectiveDate: string;
  isFutureDated: boolean;
  leadSource: string;
  adName: string;
  campaignName: string | null;
  adsetName: string | null;
  eventTypeL1: string;
  eventTypeL2: string | null;
  leadStatusRaw: string;
  statusGroup: string;
  bucket: 'Untouched' | 'Qualified' | 'Disqualified' | 'Unmapped';
  statusChangedAt: string | null;
  eventRevenue: number;
  phoneNormalized: string | null;
}

export interface NormalizedLeadsResponse {
  syncedAt: string;
  statusGroups: string[];
  records: PublicLead[];
}

export type Dimension = 'leadSource' | 'adName' | 'eventTypeL1' | 'month';

export interface DetailLead {
  leadId: number;
  customerName: string;
  customerPhone: string;
  leadStatus: string;
  eventTypeL1: string;
  effectiveDate: string;
  eventRevenue: number;
}

export interface LeadDetailResponse {
  leads: DetailLead[];
}

export interface RevenueGapLead {
  leadId: number;
  customerName: string;
  customerPhone: string;
  eventTypeL1: string;
  leadSource: string;
  leadStatus: string;
  eventDate: string | null;
  effectiveDate: string;
}

export interface RevenueGapsResponse {
  leads: RevenueGapLead[];
}

export type MetaSourceGroup = 'Lead Form' | 'Whatsapp + Instagram' | 'Incoming';

export interface AdGroupSummaryRow {
  group: MetaSourceGroup;
  leadSourceValues: string[];
  totalLeads: number;
  qualified: number;
  conversions: number;
  eventRevenue: number;
  spend: number;
  metaLeads: number;
  cpql: number | null;
  roas: number | null;
  cpc: number | null;
  leadsGap: number;
}

export interface AdSummaryResponse {
  isMock: boolean;
  /** Set when a configured live Meta token's request failed — groups below are all zero/blank, not real data. */
  error?: string;
  groups: AdGroupSummaryRow[];
}

export type DrilldownLevel = 'campaign' | 'adset' | 'ad';

export interface LeadFormDrilldownRow {
  name: string;
  totalLeads: number;
  qualified: number;
  conversions: number;
  eventRevenue: number;
  spend: number;
  metaLeads: number;
  cpql: number | null;
  roas: number | null;
  cpc: number | null;
  leadsGap: number;
}

export interface LeadFormDrilldownResponse {
  isMock: boolean;
  /** Set when a configured live Meta token's request failed — rows below are Airtable-only, not joined to real spend. */
  error?: string;
  level: DrilldownLevel;
  rows: LeadFormDrilldownRow[];
}

class ApiError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.error?.code ?? 'UNKNOWN', body?.error?.message ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

async function post<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`, { method: 'POST' });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.error?.code ?? 'UNKNOWN', body?.error?.message ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

export function fetchHealth(): Promise<HealthResponse> {
  return get<HealthResponse>('/health');
}

export interface TriggerSyncResponse {
  ok: true;
  lastSyncedAt: string | null;
  totalRecords: number;
  unmappedStatusCount: number;
}

/** Manual refresh button — runs a full sync immediately, waits for it to finish. */
export function triggerSync(): Promise<TriggerSyncResponse> {
  return post('/sync/trigger');
}

export function fetchNormalizedLeads(): Promise<NormalizedLeadsResponse> {
  return get<NormalizedLeadsResponse>('/leads/normalized');
}

export interface FetchLeadDetailParams {
  dimension: Dimension;
  value: string;
  from: string; // ISO instant — must match the boundary the client used to filter the table row
  to: string; // ISO instant
}

export function fetchLeadDetail(params: FetchLeadDetailParams): Promise<LeadDetailResponse> {
  const query = new URLSearchParams({
    dimension: params.dimension,
    value: params.value,
    from: params.from,
    to: params.to,
  }).toString();
  return get<LeadDetailResponse>(`/leads/detail?${query}`);
}

export function fetchRevenueGaps(): Promise<RevenueGapsResponse> {
  return get<RevenueGapsResponse>('/leads/revenue-gaps');
}

export interface FetchAdSummaryParams {
  from: string; // ISO instant
  to: string; // ISO instant
}

export function fetchAdSummary(params: FetchAdSummaryParams): Promise<AdSummaryResponse> {
  const query = new URLSearchParams({ from: params.from, to: params.to }).toString();
  return get<AdSummaryResponse>(`/ads/summary?${query}`);
}

export interface FetchLeadFormDrilldownParams {
  from: string; // ISO instant
  to: string; // ISO instant
  level: DrilldownLevel;
}

export function fetchLeadFormDrilldown(
  params: FetchLeadFormDrilldownParams,
): Promise<LeadFormDrilldownResponse> {
  const query = new URLSearchParams({
    from: params.from,
    to: params.to,
    level: params.level,
  }).toString();
  return get<LeadFormDrilldownResponse>(`/ads/lead-form?${query}`);
}

export interface FetchLeadFormDetailParams {
  level: DrilldownLevel;
  value: string;
  from: string; // ISO instant
  to: string; // ISO instant
}

/** Contact-number drill-through for a Lead Form Ads campaign/adset/ad row. */
export function fetchLeadFormDetail(
  params: FetchLeadFormDetailParams,
): Promise<LeadDetailResponse> {
  const query = new URLSearchParams({
    level: params.level,
    value: params.value,
    from: params.from,
    to: params.to,
  }).toString();
  return get<LeadDetailResponse>(`/ads/lead-form/detail?${query}`);
}
