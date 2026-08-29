import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, ExecuteQueryOptions, MutationRef, MutationPromise, DataConnectSettings } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;
export const dataConnectSettings: DataConnectSettings;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface CreateHardwareAssetData {
  hardwareAsset_insert: HardwareAsset_Key;
}

export interface CreateHardwareAssetVariables {
  assetTag: string;
  status: string;
  rackId: UUIDString;
}

export interface CreatePresentationData {
  presentation_insert: Presentation_Key;
}

export interface CreatePresentationVariables {
  title: string;
}

export interface CreateRackData {
  rack_insert: Rack_Key;
}

export interface CreateRackVariables {
  rackLabel: string;
  currentPowerLoad: number;
  zoneId: UUIDString;
}

export interface CreateReportWidgetData {
  reportWidget_insert: ReportWidget_Key;
}

export interface CreateReportWidgetVariables {
  widgetType: string;
  dataQueryParameters: string;
  presentationId: UUIDString;
}

export interface CreateSensorMetricData {
  sensorMetric_insert: SensorMetric_Key;
}

export interface CreateSensorMetricVariables {
  metricType: string;
  value: number;
  rackId: UUIDString;
}

export interface CreateZoneData {
  zone_insert: Zone_Key;
}

export interface CreateZoneVariables {
  zoneName: string;
  coolingType: string;
}

export interface DeleteHardwareAssetData {
  hardwareAsset_delete?: HardwareAsset_Key | null;
}

export interface DeleteHardwareAssetVariables {
  id: UUIDString;
}

export interface DeletePresentationData {
  presentation_delete?: Presentation_Key | null;
}

export interface DeletePresentationVariables {
  id: UUIDString;
}

export interface DeleteRackData {
  rack_delete?: Rack_Key | null;
}

export interface DeleteRackVariables {
  id: UUIDString;
}

export interface DeleteReportWidgetData {
  reportWidget_delete?: ReportWidget_Key | null;
}

export interface DeleteReportWidgetVariables {
  id: UUIDString;
}

export interface DeleteSensorMetricData {
  sensorMetric_delete?: SensorMetric_Key | null;
}

export interface DeleteSensorMetricVariables {
  id: UUIDString;
}

export interface DeleteZoneData {
  zone_delete?: Zone_Key | null;
}

export interface DeleteZoneVariables {
  id: UUIDString;
}

export interface GetHardwareAssetData {
  hardwareAsset?: {
    assetTag: string;
    status: string;
    rack: {
      rackLabel: string;
    };
  };
}

export interface GetHardwareAssetVariables {
  id: UUIDString;
}

export interface GetPresentationData {
  presentation?: {
    title: string;
    createdBy: string;
  };
}

export interface GetPresentationVariables {
  id: UUIDString;
}

export interface GetRackData {
  rack?: {
    rackLabel: string;
    currentPowerLoad: number;
  };
}

export interface GetRackVariables {
  id: UUIDString;
}

export interface GetReportWidgetData {
  reportWidget?: {
    widgetType: string;
    presentation: {
      title: string;
    };
  };
}

export interface GetReportWidgetVariables {
  id: UUIDString;
}

export interface GetSensorMetricData {
  sensorMetric?: {
    metricType: string;
    value: number;
    timestamp: TimestampString;
  };
}

export interface GetSensorMetricVariables {
  id: UUIDString;
}

export interface GetZoneData {
  zone?: {
    zoneName: string;
    coolingType: string;
  };
}

export interface GetZoneVariables {
  id: UUIDString;
}

export interface HardwareAsset_Key {
  id: UUIDString;
  __typename?: 'HardwareAsset_Key';
}

export interface ListHardwareAssetsData {
  hardwareAssets: ({
    assetTag: string;
    status: string;
  })[];
}

export interface ListPresentationsData {
  presentations: ({
    title: string;
    slideOrder?: number | null;
  })[];
}

export interface ListRacksData {
  racks: ({
    rackLabel: string;
    currentPowerLoad: number;
  })[];
}

export interface ListReportWidgetsData {
  reportWidgets: ({
    widgetType: string;
  })[];
}

export interface ListSensorMetricsData {
  sensorMetrics: ({
    metricType: string;
    value: number;
  })[];
}

export interface ListZonesData {
  zones: ({
    zoneName: string;
    coolingType: string;
  })[];
}

export interface Presentation_Key {
  id: UUIDString;
  __typename?: 'Presentation_Key';
}

export interface Rack_Key {
  id: UUIDString;
  __typename?: 'Rack_Key';
}

export interface ReportWidget_Key {
  id: UUIDString;
  __typename?: 'ReportWidget_Key';
}

export interface SensorMetric_Key {
  id: UUIDString;
  __typename?: 'SensorMetric_Key';
}

export interface UpdateHardwareAssetData {
  hardwareAsset_update?: HardwareAsset_Key | null;
}

export interface UpdateHardwareAssetVariables {
  id: UUIDString;
  status: string;
}

export interface UpdatePresentationData {
  presentation_update?: Presentation_Key | null;
}

export interface UpdatePresentationVariables {
  id: UUIDString;
  slideOrder: number;
}

export interface UpdateRackData {
  rack_update?: Rack_Key | null;
}

export interface UpdateRackVariables {
  id: UUIDString;
  currentPowerLoad: number;
}

export interface UpdateReportWidgetData {
  reportWidget_update?: ReportWidget_Key | null;
}

export interface UpdateReportWidgetVariables {
  id: UUIDString;
  widgetType: string;
}

export interface UpdateSensorMetricData {
  sensorMetric_update?: SensorMetric_Key | null;
}

export interface UpdateSensorMetricVariables {
  id: UUIDString;
  value: number;
}

export interface UpdateZoneData {
  zone_update?: Zone_Key | null;
}

export interface UpdateZoneVariables {
  id: UUIDString;
  coolingType: string;
}

export interface Zone_Key {
  id: UUIDString;
  __typename?: 'Zone_Key';
}

interface CreateHardwareAssetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateHardwareAssetVariables): MutationRef<CreateHardwareAssetData, CreateHardwareAssetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateHardwareAssetVariables): MutationRef<CreateHardwareAssetData, CreateHardwareAssetVariables>;
  operationName: string;
}
export const createHardwareAssetRef: CreateHardwareAssetRef;

export function createHardwareAsset(vars: CreateHardwareAssetVariables): MutationPromise<CreateHardwareAssetData, CreateHardwareAssetVariables>;
export function createHardwareAsset(dc: DataConnect, vars: CreateHardwareAssetVariables): MutationPromise<CreateHardwareAssetData, CreateHardwareAssetVariables>;

interface UpdateHardwareAssetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateHardwareAssetVariables): MutationRef<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateHardwareAssetVariables): MutationRef<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;
  operationName: string;
}
export const updateHardwareAssetRef: UpdateHardwareAssetRef;

export function updateHardwareAsset(vars: UpdateHardwareAssetVariables): MutationPromise<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;
export function updateHardwareAsset(dc: DataConnect, vars: UpdateHardwareAssetVariables): MutationPromise<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;

interface DeleteHardwareAssetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteHardwareAssetVariables): MutationRef<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteHardwareAssetVariables): MutationRef<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;
  operationName: string;
}
export const deleteHardwareAssetRef: DeleteHardwareAssetRef;

export function deleteHardwareAsset(vars: DeleteHardwareAssetVariables): MutationPromise<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;
export function deleteHardwareAsset(dc: DataConnect, vars: DeleteHardwareAssetVariables): MutationPromise<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;

interface GetHardwareAssetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetHardwareAssetVariables): QueryRef<GetHardwareAssetData, GetHardwareAssetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetHardwareAssetVariables): QueryRef<GetHardwareAssetData, GetHardwareAssetVariables>;
  operationName: string;
}
export const getHardwareAssetRef: GetHardwareAssetRef;

export function getHardwareAsset(vars: GetHardwareAssetVariables, options?: ExecuteQueryOptions): QueryPromise<GetHardwareAssetData, GetHardwareAssetVariables>;
export function getHardwareAsset(dc: DataConnect, vars: GetHardwareAssetVariables, options?: ExecuteQueryOptions): QueryPromise<GetHardwareAssetData, GetHardwareAssetVariables>;

interface ListHardwareAssetsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListHardwareAssetsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListHardwareAssetsData, undefined>;
  operationName: string;
}
export const listHardwareAssetsRef: ListHardwareAssetsRef;

export function listHardwareAssets(options?: ExecuteQueryOptions): QueryPromise<ListHardwareAssetsData, undefined>;
export function listHardwareAssets(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListHardwareAssetsData, undefined>;

interface CreateRackRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateRackVariables): MutationRef<CreateRackData, CreateRackVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateRackVariables): MutationRef<CreateRackData, CreateRackVariables>;
  operationName: string;
}
export const createRackRef: CreateRackRef;

export function createRack(vars: CreateRackVariables): MutationPromise<CreateRackData, CreateRackVariables>;
export function createRack(dc: DataConnect, vars: CreateRackVariables): MutationPromise<CreateRackData, CreateRackVariables>;

interface UpdateRackRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateRackVariables): MutationRef<UpdateRackData, UpdateRackVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateRackVariables): MutationRef<UpdateRackData, UpdateRackVariables>;
  operationName: string;
}
export const updateRackRef: UpdateRackRef;

export function updateRack(vars: UpdateRackVariables): MutationPromise<UpdateRackData, UpdateRackVariables>;
export function updateRack(dc: DataConnect, vars: UpdateRackVariables): MutationPromise<UpdateRackData, UpdateRackVariables>;

interface DeleteRackRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteRackVariables): MutationRef<DeleteRackData, DeleteRackVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteRackVariables): MutationRef<DeleteRackData, DeleteRackVariables>;
  operationName: string;
}
export const deleteRackRef: DeleteRackRef;

export function deleteRack(vars: DeleteRackVariables): MutationPromise<DeleteRackData, DeleteRackVariables>;
export function deleteRack(dc: DataConnect, vars: DeleteRackVariables): MutationPromise<DeleteRackData, DeleteRackVariables>;

interface GetRackRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetRackVariables): QueryRef<GetRackData, GetRackVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetRackVariables): QueryRef<GetRackData, GetRackVariables>;
  operationName: string;
}
export const getRackRef: GetRackRef;

export function getRack(vars: GetRackVariables, options?: ExecuteQueryOptions): QueryPromise<GetRackData, GetRackVariables>;
export function getRack(dc: DataConnect, vars: GetRackVariables, options?: ExecuteQueryOptions): QueryPromise<GetRackData, GetRackVariables>;

interface ListRacksRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListRacksData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListRacksData, undefined>;
  operationName: string;
}
export const listRacksRef: ListRacksRef;

export function listRacks(options?: ExecuteQueryOptions): QueryPromise<ListRacksData, undefined>;
export function listRacks(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListRacksData, undefined>;

interface CreateSensorMetricRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateSensorMetricVariables): MutationRef<CreateSensorMetricData, CreateSensorMetricVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateSensorMetricVariables): MutationRef<CreateSensorMetricData, CreateSensorMetricVariables>;
  operationName: string;
}
export const createSensorMetricRef: CreateSensorMetricRef;

export function createSensorMetric(vars: CreateSensorMetricVariables): MutationPromise<CreateSensorMetricData, CreateSensorMetricVariables>;
export function createSensorMetric(dc: DataConnect, vars: CreateSensorMetricVariables): MutationPromise<CreateSensorMetricData, CreateSensorMetricVariables>;

interface UpdateSensorMetricRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateSensorMetricVariables): MutationRef<UpdateSensorMetricData, UpdateSensorMetricVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateSensorMetricVariables): MutationRef<UpdateSensorMetricData, UpdateSensorMetricVariables>;
  operationName: string;
}
export const updateSensorMetricRef: UpdateSensorMetricRef;

export function updateSensorMetric(vars: UpdateSensorMetricVariables): MutationPromise<UpdateSensorMetricData, UpdateSensorMetricVariables>;
export function updateSensorMetric(dc: DataConnect, vars: UpdateSensorMetricVariables): MutationPromise<UpdateSensorMetricData, UpdateSensorMetricVariables>;

interface DeleteSensorMetricRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteSensorMetricVariables): MutationRef<DeleteSensorMetricData, DeleteSensorMetricVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteSensorMetricVariables): MutationRef<DeleteSensorMetricData, DeleteSensorMetricVariables>;
  operationName: string;
}
export const deleteSensorMetricRef: DeleteSensorMetricRef;

export function deleteSensorMetric(vars: DeleteSensorMetricVariables): MutationPromise<DeleteSensorMetricData, DeleteSensorMetricVariables>;
export function deleteSensorMetric(dc: DataConnect, vars: DeleteSensorMetricVariables): MutationPromise<DeleteSensorMetricData, DeleteSensorMetricVariables>;

interface GetSensorMetricRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetSensorMetricVariables): QueryRef<GetSensorMetricData, GetSensorMetricVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetSensorMetricVariables): QueryRef<GetSensorMetricData, GetSensorMetricVariables>;
  operationName: string;
}
export const getSensorMetricRef: GetSensorMetricRef;

export function getSensorMetric(vars: GetSensorMetricVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorMetricData, GetSensorMetricVariables>;
export function getSensorMetric(dc: DataConnect, vars: GetSensorMetricVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorMetricData, GetSensorMetricVariables>;

interface ListSensorMetricsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListSensorMetricsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListSensorMetricsData, undefined>;
  operationName: string;
}
export const listSensorMetricsRef: ListSensorMetricsRef;

export function listSensorMetrics(options?: ExecuteQueryOptions): QueryPromise<ListSensorMetricsData, undefined>;
export function listSensorMetrics(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListSensorMetricsData, undefined>;

interface CreateZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
  operationName: string;
}
export const createZoneRef: CreateZoneRef;

export function createZone(vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;
export function createZone(dc: DataConnect, vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;

interface UpdateZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
  operationName: string;
}
export const updateZoneRef: UpdateZoneRef;

export function updateZone(vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;
export function updateZone(dc: DataConnect, vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;

interface DeleteZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
  operationName: string;
}
export const deleteZoneRef: DeleteZoneRef;

export function deleteZone(vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;
export function deleteZone(dc: DataConnect, vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;

interface GetZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
  operationName: string;
}
export const getZoneRef: GetZoneRef;

export function getZone(vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;
export function getZone(dc: DataConnect, vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;

interface ListZonesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListZonesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListZonesData, undefined>;
  operationName: string;
}
export const listZonesRef: ListZonesRef;

export function listZones(options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;
export function listZones(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;

interface CreatePresentationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreatePresentationVariables): MutationRef<CreatePresentationData, CreatePresentationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreatePresentationVariables): MutationRef<CreatePresentationData, CreatePresentationVariables>;
  operationName: string;
}
export const createPresentationRef: CreatePresentationRef;

export function createPresentation(vars: CreatePresentationVariables): MutationPromise<CreatePresentationData, CreatePresentationVariables>;
export function createPresentation(dc: DataConnect, vars: CreatePresentationVariables): MutationPromise<CreatePresentationData, CreatePresentationVariables>;

interface UpdatePresentationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdatePresentationVariables): MutationRef<UpdatePresentationData, UpdatePresentationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdatePresentationVariables): MutationRef<UpdatePresentationData, UpdatePresentationVariables>;
  operationName: string;
}
export const updatePresentationRef: UpdatePresentationRef;

export function updatePresentation(vars: UpdatePresentationVariables): MutationPromise<UpdatePresentationData, UpdatePresentationVariables>;
export function updatePresentation(dc: DataConnect, vars: UpdatePresentationVariables): MutationPromise<UpdatePresentationData, UpdatePresentationVariables>;

interface DeletePresentationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeletePresentationVariables): MutationRef<DeletePresentationData, DeletePresentationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeletePresentationVariables): MutationRef<DeletePresentationData, DeletePresentationVariables>;
  operationName: string;
}
export const deletePresentationRef: DeletePresentationRef;

export function deletePresentation(vars: DeletePresentationVariables): MutationPromise<DeletePresentationData, DeletePresentationVariables>;
export function deletePresentation(dc: DataConnect, vars: DeletePresentationVariables): MutationPromise<DeletePresentationData, DeletePresentationVariables>;

interface GetPresentationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetPresentationVariables): QueryRef<GetPresentationData, GetPresentationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetPresentationVariables): QueryRef<GetPresentationData, GetPresentationVariables>;
  operationName: string;
}
export const getPresentationRef: GetPresentationRef;

export function getPresentation(vars: GetPresentationVariables, options?: ExecuteQueryOptions): QueryPromise<GetPresentationData, GetPresentationVariables>;
export function getPresentation(dc: DataConnect, vars: GetPresentationVariables, options?: ExecuteQueryOptions): QueryPromise<GetPresentationData, GetPresentationVariables>;

interface ListPresentationsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListPresentationsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListPresentationsData, undefined>;
  operationName: string;
}
export const listPresentationsRef: ListPresentationsRef;

export function listPresentations(options?: ExecuteQueryOptions): QueryPromise<ListPresentationsData, undefined>;
export function listPresentations(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListPresentationsData, undefined>;

interface CreateReportWidgetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateReportWidgetVariables): MutationRef<CreateReportWidgetData, CreateReportWidgetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateReportWidgetVariables): MutationRef<CreateReportWidgetData, CreateReportWidgetVariables>;
  operationName: string;
}
export const createReportWidgetRef: CreateReportWidgetRef;

export function createReportWidget(vars: CreateReportWidgetVariables): MutationPromise<CreateReportWidgetData, CreateReportWidgetVariables>;
export function createReportWidget(dc: DataConnect, vars: CreateReportWidgetVariables): MutationPromise<CreateReportWidgetData, CreateReportWidgetVariables>;

interface UpdateReportWidgetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateReportWidgetVariables): MutationRef<UpdateReportWidgetData, UpdateReportWidgetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateReportWidgetVariables): MutationRef<UpdateReportWidgetData, UpdateReportWidgetVariables>;
  operationName: string;
}
export const updateReportWidgetRef: UpdateReportWidgetRef;

export function updateReportWidget(vars: UpdateReportWidgetVariables): MutationPromise<UpdateReportWidgetData, UpdateReportWidgetVariables>;
export function updateReportWidget(dc: DataConnect, vars: UpdateReportWidgetVariables): MutationPromise<UpdateReportWidgetData, UpdateReportWidgetVariables>;

interface DeleteReportWidgetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteReportWidgetVariables): MutationRef<DeleteReportWidgetData, DeleteReportWidgetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteReportWidgetVariables): MutationRef<DeleteReportWidgetData, DeleteReportWidgetVariables>;
  operationName: string;
}
export const deleteReportWidgetRef: DeleteReportWidgetRef;

export function deleteReportWidget(vars: DeleteReportWidgetVariables): MutationPromise<DeleteReportWidgetData, DeleteReportWidgetVariables>;
export function deleteReportWidget(dc: DataConnect, vars: DeleteReportWidgetVariables): MutationPromise<DeleteReportWidgetData, DeleteReportWidgetVariables>;

interface GetReportWidgetRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetReportWidgetVariables): QueryRef<GetReportWidgetData, GetReportWidgetVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetReportWidgetVariables): QueryRef<GetReportWidgetData, GetReportWidgetVariables>;
  operationName: string;
}
export const getReportWidgetRef: GetReportWidgetRef;

export function getReportWidget(vars: GetReportWidgetVariables, options?: ExecuteQueryOptions): QueryPromise<GetReportWidgetData, GetReportWidgetVariables>;
export function getReportWidget(dc: DataConnect, vars: GetReportWidgetVariables, options?: ExecuteQueryOptions): QueryPromise<GetReportWidgetData, GetReportWidgetVariables>;

interface ListReportWidgetsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListReportWidgetsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListReportWidgetsData, undefined>;
  operationName: string;
}
export const listReportWidgetsRef: ListReportWidgetsRef;

export function listReportWidgets(options?: ExecuteQueryOptions): QueryPromise<ListReportWidgetsData, undefined>;
export function listReportWidgets(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListReportWidgetsData, undefined>;

