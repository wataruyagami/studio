import { CreateHardwareAssetData, CreateHardwareAssetVariables, UpdateHardwareAssetData, UpdateHardwareAssetVariables, DeleteHardwareAssetData, DeleteHardwareAssetVariables, GetHardwareAssetData, GetHardwareAssetVariables, ListHardwareAssetsData, CreateRackData, CreateRackVariables, UpdateRackData, UpdateRackVariables, DeleteRackData, DeleteRackVariables, GetRackData, GetRackVariables, ListRacksData, CreateSensorMetricData, CreateSensorMetricVariables, UpdateSensorMetricData, UpdateSensorMetricVariables, DeleteSensorMetricData, DeleteSensorMetricVariables, GetSensorMetricData, GetSensorMetricVariables, ListSensorMetricsData, CreateZoneData, CreateZoneVariables, UpdateZoneData, UpdateZoneVariables, DeleteZoneData, DeleteZoneVariables, GetZoneData, GetZoneVariables, ListZonesData, CreatePresentationData, CreatePresentationVariables, UpdatePresentationData, UpdatePresentationVariables, DeletePresentationData, DeletePresentationVariables, GetPresentationData, GetPresentationVariables, ListPresentationsData, CreateReportWidgetData, CreateReportWidgetVariables, UpdateReportWidgetData, UpdateReportWidgetVariables, DeleteReportWidgetData, DeleteReportWidgetVariables, GetReportWidgetData, GetReportWidgetVariables, ListReportWidgetsData } from '../';
import { UseDataConnectQueryResult, useDataConnectQueryOptions, UseDataConnectMutationResult, useDataConnectMutationOptions} from '@tanstack-query-firebase/react/data-connect';
import { UseQueryResult, UseMutationResult} from '@tanstack/react-query';
import { DataConnect } from 'firebase/data-connect';
import { FirebaseError } from 'firebase/app';


export function useCreateHardwareAsset(options?: useDataConnectMutationOptions<CreateHardwareAssetData, FirebaseError, CreateHardwareAssetVariables>): UseDataConnectMutationResult<CreateHardwareAssetData, CreateHardwareAssetVariables>;
export function useCreateHardwareAsset(dc: DataConnect, options?: useDataConnectMutationOptions<CreateHardwareAssetData, FirebaseError, CreateHardwareAssetVariables>): UseDataConnectMutationResult<CreateHardwareAssetData, CreateHardwareAssetVariables>;

export function useUpdateHardwareAsset(options?: useDataConnectMutationOptions<UpdateHardwareAssetData, FirebaseError, UpdateHardwareAssetVariables>): UseDataConnectMutationResult<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;
export function useUpdateHardwareAsset(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateHardwareAssetData, FirebaseError, UpdateHardwareAssetVariables>): UseDataConnectMutationResult<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;

export function useDeleteHardwareAsset(options?: useDataConnectMutationOptions<DeleteHardwareAssetData, FirebaseError, DeleteHardwareAssetVariables>): UseDataConnectMutationResult<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;
export function useDeleteHardwareAsset(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteHardwareAssetData, FirebaseError, DeleteHardwareAssetVariables>): UseDataConnectMutationResult<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;

export function useGetHardwareAsset(vars: GetHardwareAssetVariables, options?: useDataConnectQueryOptions<GetHardwareAssetData>): UseDataConnectQueryResult<GetHardwareAssetData, GetHardwareAssetVariables>;
export function useGetHardwareAsset(dc: DataConnect, vars: GetHardwareAssetVariables, options?: useDataConnectQueryOptions<GetHardwareAssetData>): UseDataConnectQueryResult<GetHardwareAssetData, GetHardwareAssetVariables>;

export function useListHardwareAssets(options?: useDataConnectQueryOptions<ListHardwareAssetsData>): UseDataConnectQueryResult<ListHardwareAssetsData, undefined>;
export function useListHardwareAssets(dc: DataConnect, options?: useDataConnectQueryOptions<ListHardwareAssetsData>): UseDataConnectQueryResult<ListHardwareAssetsData, undefined>;

export function useCreateRack(options?: useDataConnectMutationOptions<CreateRackData, FirebaseError, CreateRackVariables>): UseDataConnectMutationResult<CreateRackData, CreateRackVariables>;
export function useCreateRack(dc: DataConnect, options?: useDataConnectMutationOptions<CreateRackData, FirebaseError, CreateRackVariables>): UseDataConnectMutationResult<CreateRackData, CreateRackVariables>;

export function useUpdateRack(options?: useDataConnectMutationOptions<UpdateRackData, FirebaseError, UpdateRackVariables>): UseDataConnectMutationResult<UpdateRackData, UpdateRackVariables>;
export function useUpdateRack(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateRackData, FirebaseError, UpdateRackVariables>): UseDataConnectMutationResult<UpdateRackData, UpdateRackVariables>;

export function useDeleteRack(options?: useDataConnectMutationOptions<DeleteRackData, FirebaseError, DeleteRackVariables>): UseDataConnectMutationResult<DeleteRackData, DeleteRackVariables>;
export function useDeleteRack(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteRackData, FirebaseError, DeleteRackVariables>): UseDataConnectMutationResult<DeleteRackData, DeleteRackVariables>;

export function useGetRack(vars: GetRackVariables, options?: useDataConnectQueryOptions<GetRackData>): UseDataConnectQueryResult<GetRackData, GetRackVariables>;
export function useGetRack(dc: DataConnect, vars: GetRackVariables, options?: useDataConnectQueryOptions<GetRackData>): UseDataConnectQueryResult<GetRackData, GetRackVariables>;

export function useListRacks(options?: useDataConnectQueryOptions<ListRacksData>): UseDataConnectQueryResult<ListRacksData, undefined>;
export function useListRacks(dc: DataConnect, options?: useDataConnectQueryOptions<ListRacksData>): UseDataConnectQueryResult<ListRacksData, undefined>;

export function useCreateSensorMetric(options?: useDataConnectMutationOptions<CreateSensorMetricData, FirebaseError, CreateSensorMetricVariables>): UseDataConnectMutationResult<CreateSensorMetricData, CreateSensorMetricVariables>;
export function useCreateSensorMetric(dc: DataConnect, options?: useDataConnectMutationOptions<CreateSensorMetricData, FirebaseError, CreateSensorMetricVariables>): UseDataConnectMutationResult<CreateSensorMetricData, CreateSensorMetricVariables>;

export function useUpdateSensorMetric(options?: useDataConnectMutationOptions<UpdateSensorMetricData, FirebaseError, UpdateSensorMetricVariables>): UseDataConnectMutationResult<UpdateSensorMetricData, UpdateSensorMetricVariables>;
export function useUpdateSensorMetric(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateSensorMetricData, FirebaseError, UpdateSensorMetricVariables>): UseDataConnectMutationResult<UpdateSensorMetricData, UpdateSensorMetricVariables>;

export function useDeleteSensorMetric(options?: useDataConnectMutationOptions<DeleteSensorMetricData, FirebaseError, DeleteSensorMetricVariables>): UseDataConnectMutationResult<DeleteSensorMetricData, DeleteSensorMetricVariables>;
export function useDeleteSensorMetric(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteSensorMetricData, FirebaseError, DeleteSensorMetricVariables>): UseDataConnectMutationResult<DeleteSensorMetricData, DeleteSensorMetricVariables>;

export function useGetSensorMetric(vars: GetSensorMetricVariables, options?: useDataConnectQueryOptions<GetSensorMetricData>): UseDataConnectQueryResult<GetSensorMetricData, GetSensorMetricVariables>;
export function useGetSensorMetric(dc: DataConnect, vars: GetSensorMetricVariables, options?: useDataConnectQueryOptions<GetSensorMetricData>): UseDataConnectQueryResult<GetSensorMetricData, GetSensorMetricVariables>;

export function useListSensorMetrics(options?: useDataConnectQueryOptions<ListSensorMetricsData>): UseDataConnectQueryResult<ListSensorMetricsData, undefined>;
export function useListSensorMetrics(dc: DataConnect, options?: useDataConnectQueryOptions<ListSensorMetricsData>): UseDataConnectQueryResult<ListSensorMetricsData, undefined>;

export function useCreateZone(options?: useDataConnectMutationOptions<CreateZoneData, FirebaseError, CreateZoneVariables>): UseDataConnectMutationResult<CreateZoneData, CreateZoneVariables>;
export function useCreateZone(dc: DataConnect, options?: useDataConnectMutationOptions<CreateZoneData, FirebaseError, CreateZoneVariables>): UseDataConnectMutationResult<CreateZoneData, CreateZoneVariables>;

export function useUpdateZone(options?: useDataConnectMutationOptions<UpdateZoneData, FirebaseError, UpdateZoneVariables>): UseDataConnectMutationResult<UpdateZoneData, UpdateZoneVariables>;
export function useUpdateZone(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateZoneData, FirebaseError, UpdateZoneVariables>): UseDataConnectMutationResult<UpdateZoneData, UpdateZoneVariables>;

export function useDeleteZone(options?: useDataConnectMutationOptions<DeleteZoneData, FirebaseError, DeleteZoneVariables>): UseDataConnectMutationResult<DeleteZoneData, DeleteZoneVariables>;
export function useDeleteZone(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteZoneData, FirebaseError, DeleteZoneVariables>): UseDataConnectMutationResult<DeleteZoneData, DeleteZoneVariables>;

export function useGetZone(vars: GetZoneVariables, options?: useDataConnectQueryOptions<GetZoneData>): UseDataConnectQueryResult<GetZoneData, GetZoneVariables>;
export function useGetZone(dc: DataConnect, vars: GetZoneVariables, options?: useDataConnectQueryOptions<GetZoneData>): UseDataConnectQueryResult<GetZoneData, GetZoneVariables>;

export function useListZones(options?: useDataConnectQueryOptions<ListZonesData>): UseDataConnectQueryResult<ListZonesData, undefined>;
export function useListZones(dc: DataConnect, options?: useDataConnectQueryOptions<ListZonesData>): UseDataConnectQueryResult<ListZonesData, undefined>;

export function useCreatePresentation(options?: useDataConnectMutationOptions<CreatePresentationData, FirebaseError, CreatePresentationVariables>): UseDataConnectMutationResult<CreatePresentationData, CreatePresentationVariables>;
export function useCreatePresentation(dc: DataConnect, options?: useDataConnectMutationOptions<CreatePresentationData, FirebaseError, CreatePresentationVariables>): UseDataConnectMutationResult<CreatePresentationData, CreatePresentationVariables>;

export function useUpdatePresentation(options?: useDataConnectMutationOptions<UpdatePresentationData, FirebaseError, UpdatePresentationVariables>): UseDataConnectMutationResult<UpdatePresentationData, UpdatePresentationVariables>;
export function useUpdatePresentation(dc: DataConnect, options?: useDataConnectMutationOptions<UpdatePresentationData, FirebaseError, UpdatePresentationVariables>): UseDataConnectMutationResult<UpdatePresentationData, UpdatePresentationVariables>;

export function useDeletePresentation(options?: useDataConnectMutationOptions<DeletePresentationData, FirebaseError, DeletePresentationVariables>): UseDataConnectMutationResult<DeletePresentationData, DeletePresentationVariables>;
export function useDeletePresentation(dc: DataConnect, options?: useDataConnectMutationOptions<DeletePresentationData, FirebaseError, DeletePresentationVariables>): UseDataConnectMutationResult<DeletePresentationData, DeletePresentationVariables>;

export function useGetPresentation(vars: GetPresentationVariables, options?: useDataConnectQueryOptions<GetPresentationData>): UseDataConnectQueryResult<GetPresentationData, GetPresentationVariables>;
export function useGetPresentation(dc: DataConnect, vars: GetPresentationVariables, options?: useDataConnectQueryOptions<GetPresentationData>): UseDataConnectQueryResult<GetPresentationData, GetPresentationVariables>;

export function useListPresentations(options?: useDataConnectQueryOptions<ListPresentationsData>): UseDataConnectQueryResult<ListPresentationsData, undefined>;
export function useListPresentations(dc: DataConnect, options?: useDataConnectQueryOptions<ListPresentationsData>): UseDataConnectQueryResult<ListPresentationsData, undefined>;

export function useCreateReportWidget(options?: useDataConnectMutationOptions<CreateReportWidgetData, FirebaseError, CreateReportWidgetVariables>): UseDataConnectMutationResult<CreateReportWidgetData, CreateReportWidgetVariables>;
export function useCreateReportWidget(dc: DataConnect, options?: useDataConnectMutationOptions<CreateReportWidgetData, FirebaseError, CreateReportWidgetVariables>): UseDataConnectMutationResult<CreateReportWidgetData, CreateReportWidgetVariables>;

export function useUpdateReportWidget(options?: useDataConnectMutationOptions<UpdateReportWidgetData, FirebaseError, UpdateReportWidgetVariables>): UseDataConnectMutationResult<UpdateReportWidgetData, UpdateReportWidgetVariables>;
export function useUpdateReportWidget(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateReportWidgetData, FirebaseError, UpdateReportWidgetVariables>): UseDataConnectMutationResult<UpdateReportWidgetData, UpdateReportWidgetVariables>;

export function useDeleteReportWidget(options?: useDataConnectMutationOptions<DeleteReportWidgetData, FirebaseError, DeleteReportWidgetVariables>): UseDataConnectMutationResult<DeleteReportWidgetData, DeleteReportWidgetVariables>;
export function useDeleteReportWidget(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteReportWidgetData, FirebaseError, DeleteReportWidgetVariables>): UseDataConnectMutationResult<DeleteReportWidgetData, DeleteReportWidgetVariables>;

export function useGetReportWidget(vars: GetReportWidgetVariables, options?: useDataConnectQueryOptions<GetReportWidgetData>): UseDataConnectQueryResult<GetReportWidgetData, GetReportWidgetVariables>;
export function useGetReportWidget(dc: DataConnect, vars: GetReportWidgetVariables, options?: useDataConnectQueryOptions<GetReportWidgetData>): UseDataConnectQueryResult<GetReportWidgetData, GetReportWidgetVariables>;

export function useListReportWidgets(options?: useDataConnectQueryOptions<ListReportWidgetsData>): UseDataConnectQueryResult<ListReportWidgetsData, undefined>;
export function useListReportWidgets(dc: DataConnect, options?: useDataConnectQueryOptions<ListReportWidgetsData>): UseDataConnectQueryResult<ListReportWidgetsData, undefined>;
