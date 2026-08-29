import { ConnectorConfig, DataConnect, OperationOptions, ExecuteOperationResponse } from 'firebase-admin/data-connect';

export const connectorConfig: ConnectorConfig;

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

/** Generated Node Admin SDK operation action function for the 'CreateHardwareAsset' Mutation. Allow users to execute without passing in DataConnect. */
export function createHardwareAsset(dc: DataConnect, vars: CreateHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateHardwareAssetData>>;
/** Generated Node Admin SDK operation action function for the 'CreateHardwareAsset' Mutation. Allow users to pass in custom DataConnect instances. */
export function createHardwareAsset(vars: CreateHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateHardwareAssetData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateHardwareAsset' Mutation. Allow users to execute without passing in DataConnect. */
export function updateHardwareAsset(dc: DataConnect, vars: UpdateHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateHardwareAssetData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateHardwareAsset' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateHardwareAsset(vars: UpdateHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateHardwareAssetData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteHardwareAsset' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteHardwareAsset(dc: DataConnect, vars: DeleteHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteHardwareAssetData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteHardwareAsset' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteHardwareAsset(vars: DeleteHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteHardwareAssetData>>;

/** Generated Node Admin SDK operation action function for the 'GetHardwareAsset' Query. Allow users to execute without passing in DataConnect. */
export function getHardwareAsset(dc: DataConnect, vars: GetHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetHardwareAssetData>>;
/** Generated Node Admin SDK operation action function for the 'GetHardwareAsset' Query. Allow users to pass in custom DataConnect instances. */
export function getHardwareAsset(vars: GetHardwareAssetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetHardwareAssetData>>;

/** Generated Node Admin SDK operation action function for the 'ListHardwareAssets' Query. Allow users to execute without passing in DataConnect. */
export function listHardwareAssets(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListHardwareAssetsData>>;
/** Generated Node Admin SDK operation action function for the 'ListHardwareAssets' Query. Allow users to pass in custom DataConnect instances. */
export function listHardwareAssets(options?: OperationOptions): Promise<ExecuteOperationResponse<ListHardwareAssetsData>>;

/** Generated Node Admin SDK operation action function for the 'CreateRack' Mutation. Allow users to execute without passing in DataConnect. */
export function createRack(dc: DataConnect, vars: CreateRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateRackData>>;
/** Generated Node Admin SDK operation action function for the 'CreateRack' Mutation. Allow users to pass in custom DataConnect instances. */
export function createRack(vars: CreateRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateRackData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateRack' Mutation. Allow users to execute without passing in DataConnect. */
export function updateRack(dc: DataConnect, vars: UpdateRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateRackData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateRack' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateRack(vars: UpdateRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateRackData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteRack' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteRack(dc: DataConnect, vars: DeleteRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteRackData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteRack' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteRack(vars: DeleteRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteRackData>>;

/** Generated Node Admin SDK operation action function for the 'GetRack' Query. Allow users to execute without passing in DataConnect. */
export function getRack(dc: DataConnect, vars: GetRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetRackData>>;
/** Generated Node Admin SDK operation action function for the 'GetRack' Query. Allow users to pass in custom DataConnect instances. */
export function getRack(vars: GetRackVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetRackData>>;

/** Generated Node Admin SDK operation action function for the 'ListRacks' Query. Allow users to execute without passing in DataConnect. */
export function listRacks(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListRacksData>>;
/** Generated Node Admin SDK operation action function for the 'ListRacks' Query. Allow users to pass in custom DataConnect instances. */
export function listRacks(options?: OperationOptions): Promise<ExecuteOperationResponse<ListRacksData>>;

/** Generated Node Admin SDK operation action function for the 'CreateSensorMetric' Mutation. Allow users to execute without passing in DataConnect. */
export function createSensorMetric(dc: DataConnect, vars: CreateSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateSensorMetricData>>;
/** Generated Node Admin SDK operation action function for the 'CreateSensorMetric' Mutation. Allow users to pass in custom DataConnect instances. */
export function createSensorMetric(vars: CreateSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateSensorMetricData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateSensorMetric' Mutation. Allow users to execute without passing in DataConnect. */
export function updateSensorMetric(dc: DataConnect, vars: UpdateSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateSensorMetricData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateSensorMetric' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateSensorMetric(vars: UpdateSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateSensorMetricData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteSensorMetric' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteSensorMetric(dc: DataConnect, vars: DeleteSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteSensorMetricData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteSensorMetric' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteSensorMetric(vars: DeleteSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteSensorMetricData>>;

/** Generated Node Admin SDK operation action function for the 'GetSensorMetric' Query. Allow users to execute without passing in DataConnect. */
export function getSensorMetric(dc: DataConnect, vars: GetSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetSensorMetricData>>;
/** Generated Node Admin SDK operation action function for the 'GetSensorMetric' Query. Allow users to pass in custom DataConnect instances. */
export function getSensorMetric(vars: GetSensorMetricVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetSensorMetricData>>;

/** Generated Node Admin SDK operation action function for the 'ListSensorMetrics' Query. Allow users to execute without passing in DataConnect. */
export function listSensorMetrics(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListSensorMetricsData>>;
/** Generated Node Admin SDK operation action function for the 'ListSensorMetrics' Query. Allow users to pass in custom DataConnect instances. */
export function listSensorMetrics(options?: OperationOptions): Promise<ExecuteOperationResponse<ListSensorMetricsData>>;

/** Generated Node Admin SDK operation action function for the 'CreateZone' Mutation. Allow users to execute without passing in DataConnect. */
export function createZone(dc: DataConnect, vars: CreateZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateZoneData>>;
/** Generated Node Admin SDK operation action function for the 'CreateZone' Mutation. Allow users to pass in custom DataConnect instances. */
export function createZone(vars: CreateZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateZoneData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateZone' Mutation. Allow users to execute without passing in DataConnect. */
export function updateZone(dc: DataConnect, vars: UpdateZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateZoneData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateZone' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateZone(vars: UpdateZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateZoneData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteZone' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteZone(dc: DataConnect, vars: DeleteZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteZoneData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteZone' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteZone(vars: DeleteZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteZoneData>>;

/** Generated Node Admin SDK operation action function for the 'GetZone' Query. Allow users to execute without passing in DataConnect. */
export function getZone(dc: DataConnect, vars: GetZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetZoneData>>;
/** Generated Node Admin SDK operation action function for the 'GetZone' Query. Allow users to pass in custom DataConnect instances. */
export function getZone(vars: GetZoneVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetZoneData>>;

/** Generated Node Admin SDK operation action function for the 'ListZones' Query. Allow users to execute without passing in DataConnect. */
export function listZones(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListZonesData>>;
/** Generated Node Admin SDK operation action function for the 'ListZones' Query. Allow users to pass in custom DataConnect instances. */
export function listZones(options?: OperationOptions): Promise<ExecuteOperationResponse<ListZonesData>>;

/** Generated Node Admin SDK operation action function for the 'CreatePresentation' Mutation. Allow users to execute without passing in DataConnect. */
export function createPresentation(dc: DataConnect, vars: CreatePresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreatePresentationData>>;
/** Generated Node Admin SDK operation action function for the 'CreatePresentation' Mutation. Allow users to pass in custom DataConnect instances. */
export function createPresentation(vars: CreatePresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreatePresentationData>>;

/** Generated Node Admin SDK operation action function for the 'UpdatePresentation' Mutation. Allow users to execute without passing in DataConnect. */
export function updatePresentation(dc: DataConnect, vars: UpdatePresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdatePresentationData>>;
/** Generated Node Admin SDK operation action function for the 'UpdatePresentation' Mutation. Allow users to pass in custom DataConnect instances. */
export function updatePresentation(vars: UpdatePresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdatePresentationData>>;

/** Generated Node Admin SDK operation action function for the 'DeletePresentation' Mutation. Allow users to execute without passing in DataConnect. */
export function deletePresentation(dc: DataConnect, vars: DeletePresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeletePresentationData>>;
/** Generated Node Admin SDK operation action function for the 'DeletePresentation' Mutation. Allow users to pass in custom DataConnect instances. */
export function deletePresentation(vars: DeletePresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeletePresentationData>>;

/** Generated Node Admin SDK operation action function for the 'GetPresentation' Query. Allow users to execute without passing in DataConnect. */
export function getPresentation(dc: DataConnect, vars: GetPresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetPresentationData>>;
/** Generated Node Admin SDK operation action function for the 'GetPresentation' Query. Allow users to pass in custom DataConnect instances. */
export function getPresentation(vars: GetPresentationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetPresentationData>>;

/** Generated Node Admin SDK operation action function for the 'ListPresentations' Query. Allow users to execute without passing in DataConnect. */
export function listPresentations(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListPresentationsData>>;
/** Generated Node Admin SDK operation action function for the 'ListPresentations' Query. Allow users to pass in custom DataConnect instances. */
export function listPresentations(options?: OperationOptions): Promise<ExecuteOperationResponse<ListPresentationsData>>;

/** Generated Node Admin SDK operation action function for the 'CreateReportWidget' Mutation. Allow users to execute without passing in DataConnect. */
export function createReportWidget(dc: DataConnect, vars: CreateReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateReportWidgetData>>;
/** Generated Node Admin SDK operation action function for the 'CreateReportWidget' Mutation. Allow users to pass in custom DataConnect instances. */
export function createReportWidget(vars: CreateReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateReportWidgetData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateReportWidget' Mutation. Allow users to execute without passing in DataConnect. */
export function updateReportWidget(dc: DataConnect, vars: UpdateReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateReportWidgetData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateReportWidget' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateReportWidget(vars: UpdateReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateReportWidgetData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteReportWidget' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteReportWidget(dc: DataConnect, vars: DeleteReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteReportWidgetData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteReportWidget' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteReportWidget(vars: DeleteReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteReportWidgetData>>;

/** Generated Node Admin SDK operation action function for the 'GetReportWidget' Query. Allow users to execute without passing in DataConnect. */
export function getReportWidget(dc: DataConnect, vars: GetReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetReportWidgetData>>;
/** Generated Node Admin SDK operation action function for the 'GetReportWidget' Query. Allow users to pass in custom DataConnect instances. */
export function getReportWidget(vars: GetReportWidgetVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetReportWidgetData>>;

/** Generated Node Admin SDK operation action function for the 'ListReportWidgets' Query. Allow users to execute without passing in DataConnect. */
export function listReportWidgets(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListReportWidgetsData>>;
/** Generated Node Admin SDK operation action function for the 'ListReportWidgets' Query. Allow users to pass in custom DataConnect instances. */
export function listReportWidgets(options?: OperationOptions): Promise<ExecuteOperationResponse<ListReportWidgetsData>>;

