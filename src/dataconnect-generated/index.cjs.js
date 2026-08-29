const { queryRef, executeQuery, validateArgsWithOptions, mutationRef, executeMutation, validateArgs, makeMemoryCacheProvider } = require('firebase/data-connect');

const connectorConfig = {
  connector: 'example',
  service: 'masterreportreskukar',
  location: 'asia-southeast1'
};
exports.connectorConfig = connectorConfig;
const dataConnectSettings = {
  cacheSettings: {
    cacheProvider: makeMemoryCacheProvider()
  }
};
exports.dataConnectSettings = dataConnectSettings;

const createHardwareAssetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateHardwareAsset', inputVars);
}
createHardwareAssetRef.operationName = 'CreateHardwareAsset';
exports.createHardwareAssetRef = createHardwareAssetRef;

exports.createHardwareAsset = function createHardwareAsset(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createHardwareAssetRef(dcInstance, inputVars));
}
;

const updateHardwareAssetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateHardwareAsset', inputVars);
}
updateHardwareAssetRef.operationName = 'UpdateHardwareAsset';
exports.updateHardwareAssetRef = updateHardwareAssetRef;

exports.updateHardwareAsset = function updateHardwareAsset(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateHardwareAssetRef(dcInstance, inputVars));
}
;

const deleteHardwareAssetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteHardwareAsset', inputVars);
}
deleteHardwareAssetRef.operationName = 'DeleteHardwareAsset';
exports.deleteHardwareAssetRef = deleteHardwareAssetRef;

exports.deleteHardwareAsset = function deleteHardwareAsset(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteHardwareAssetRef(dcInstance, inputVars));
}
;

const getHardwareAssetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetHardwareAsset', inputVars);
}
getHardwareAssetRef.operationName = 'GetHardwareAsset';
exports.getHardwareAssetRef = getHardwareAssetRef;

exports.getHardwareAsset = function getHardwareAsset(dcOrVars, varsOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getHardwareAssetRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listHardwareAssetsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListHardwareAssets');
}
listHardwareAssetsRef.operationName = 'ListHardwareAssets';
exports.listHardwareAssetsRef = listHardwareAssetsRef;

exports.listHardwareAssets = function listHardwareAssets(dcOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listHardwareAssetsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const createRackRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateRack', inputVars);
}
createRackRef.operationName = 'CreateRack';
exports.createRackRef = createRackRef;

exports.createRack = function createRack(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createRackRef(dcInstance, inputVars));
}
;

const updateRackRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateRack', inputVars);
}
updateRackRef.operationName = 'UpdateRack';
exports.updateRackRef = updateRackRef;

exports.updateRack = function updateRack(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateRackRef(dcInstance, inputVars));
}
;

const deleteRackRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteRack', inputVars);
}
deleteRackRef.operationName = 'DeleteRack';
exports.deleteRackRef = deleteRackRef;

exports.deleteRack = function deleteRack(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteRackRef(dcInstance, inputVars));
}
;

const getRackRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetRack', inputVars);
}
getRackRef.operationName = 'GetRack';
exports.getRackRef = getRackRef;

exports.getRack = function getRack(dcOrVars, varsOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getRackRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listRacksRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListRacks');
}
listRacksRef.operationName = 'ListRacks';
exports.listRacksRef = listRacksRef;

exports.listRacks = function listRacks(dcOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listRacksRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const createSensorMetricRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateSensorMetric', inputVars);
}
createSensorMetricRef.operationName = 'CreateSensorMetric';
exports.createSensorMetricRef = createSensorMetricRef;

exports.createSensorMetric = function createSensorMetric(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createSensorMetricRef(dcInstance, inputVars));
}
;

const updateSensorMetricRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateSensorMetric', inputVars);
}
updateSensorMetricRef.operationName = 'UpdateSensorMetric';
exports.updateSensorMetricRef = updateSensorMetricRef;

exports.updateSensorMetric = function updateSensorMetric(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateSensorMetricRef(dcInstance, inputVars));
}
;

const deleteSensorMetricRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteSensorMetric', inputVars);
}
deleteSensorMetricRef.operationName = 'DeleteSensorMetric';
exports.deleteSensorMetricRef = deleteSensorMetricRef;

exports.deleteSensorMetric = function deleteSensorMetric(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteSensorMetricRef(dcInstance, inputVars));
}
;

const getSensorMetricRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetSensorMetric', inputVars);
}
getSensorMetricRef.operationName = 'GetSensorMetric';
exports.getSensorMetricRef = getSensorMetricRef;

exports.getSensorMetric = function getSensorMetric(dcOrVars, varsOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getSensorMetricRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listSensorMetricsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListSensorMetrics');
}
listSensorMetricsRef.operationName = 'ListSensorMetrics';
exports.listSensorMetricsRef = listSensorMetricsRef;

exports.listSensorMetrics = function listSensorMetrics(dcOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listSensorMetricsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const createZoneRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateZone', inputVars);
}
createZoneRef.operationName = 'CreateZone';
exports.createZoneRef = createZoneRef;

exports.createZone = function createZone(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createZoneRef(dcInstance, inputVars));
}
;

const updateZoneRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateZone', inputVars);
}
updateZoneRef.operationName = 'UpdateZone';
exports.updateZoneRef = updateZoneRef;

exports.updateZone = function updateZone(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateZoneRef(dcInstance, inputVars));
}
;

const deleteZoneRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteZone', inputVars);
}
deleteZoneRef.operationName = 'DeleteZone';
exports.deleteZoneRef = deleteZoneRef;

exports.deleteZone = function deleteZone(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteZoneRef(dcInstance, inputVars));
}
;

const getZoneRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetZone', inputVars);
}
getZoneRef.operationName = 'GetZone';
exports.getZoneRef = getZoneRef;

exports.getZone = function getZone(dcOrVars, varsOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getZoneRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listZonesRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListZones');
}
listZonesRef.operationName = 'ListZones';
exports.listZonesRef = listZonesRef;

exports.listZones = function listZones(dcOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listZonesRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const createPresentationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreatePresentation', inputVars);
}
createPresentationRef.operationName = 'CreatePresentation';
exports.createPresentationRef = createPresentationRef;

exports.createPresentation = function createPresentation(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createPresentationRef(dcInstance, inputVars));
}
;

const updatePresentationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdatePresentation', inputVars);
}
updatePresentationRef.operationName = 'UpdatePresentation';
exports.updatePresentationRef = updatePresentationRef;

exports.updatePresentation = function updatePresentation(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updatePresentationRef(dcInstance, inputVars));
}
;

const deletePresentationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeletePresentation', inputVars);
}
deletePresentationRef.operationName = 'DeletePresentation';
exports.deletePresentationRef = deletePresentationRef;

exports.deletePresentation = function deletePresentation(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deletePresentationRef(dcInstance, inputVars));
}
;

const getPresentationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetPresentation', inputVars);
}
getPresentationRef.operationName = 'GetPresentation';
exports.getPresentationRef = getPresentationRef;

exports.getPresentation = function getPresentation(dcOrVars, varsOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getPresentationRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listPresentationsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListPresentations');
}
listPresentationsRef.operationName = 'ListPresentations';
exports.listPresentationsRef = listPresentationsRef;

exports.listPresentations = function listPresentations(dcOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listPresentationsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const createReportWidgetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateReportWidget', inputVars);
}
createReportWidgetRef.operationName = 'CreateReportWidget';
exports.createReportWidgetRef = createReportWidgetRef;

exports.createReportWidget = function createReportWidget(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createReportWidgetRef(dcInstance, inputVars));
}
;

const updateReportWidgetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateReportWidget', inputVars);
}
updateReportWidgetRef.operationName = 'UpdateReportWidget';
exports.updateReportWidgetRef = updateReportWidgetRef;

exports.updateReportWidget = function updateReportWidget(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateReportWidgetRef(dcInstance, inputVars));
}
;

const deleteReportWidgetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteReportWidget', inputVars);
}
deleteReportWidgetRef.operationName = 'DeleteReportWidget';
exports.deleteReportWidgetRef = deleteReportWidgetRef;

exports.deleteReportWidget = function deleteReportWidget(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteReportWidgetRef(dcInstance, inputVars));
}
;

const getReportWidgetRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetReportWidget', inputVars);
}
getReportWidgetRef.operationName = 'GetReportWidget';
exports.getReportWidgetRef = getReportWidgetRef;

exports.getReportWidget = function getReportWidget(dcOrVars, varsOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getReportWidgetRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listReportWidgetsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListReportWidgets');
}
listReportWidgetsRef.operationName = 'ListReportWidgets';
exports.listReportWidgetsRef = listReportWidgetsRef;

exports.listReportWidgets = function listReportWidgets(dcOrOptions, options) {
  
  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listReportWidgetsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;
