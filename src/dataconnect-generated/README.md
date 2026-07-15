# Generated TypeScript README
This README will guide you through the process of using the generated JavaScript SDK package for the connector `example`. It will also provide examples on how to use your generated SDK to call your Data Connect queries and mutations.

**If you're looking for the `React README`, you can find it at [`dataconnect-generated/react/README.md`](./react/README.md)**

***NOTE:** This README is generated alongside the generated SDK. If you make changes to this file, they will be overwritten when the SDK is regenerated.*

# Table of Contents
- [**Overview**](#generated-javascript-readme)
- [**Accessing the connector**](#accessing-the-connector)
  - [*Connecting to the local Emulator*](#connecting-to-the-local-emulator)
- [**Queries**](#queries)
  - [*GetHardwareAsset*](#gethardwareasset)
  - [*ListHardwareAssets*](#listhardwareassets)
  - [*GetRack*](#getrack)
  - [*ListRacks*](#listracks)
  - [*GetSensorMetric*](#getsensormetric)
  - [*ListSensorMetrics*](#listsensormetrics)
  - [*GetZone*](#getzone)
  - [*ListZones*](#listzones)
  - [*GetPresentation*](#getpresentation)
  - [*ListPresentations*](#listpresentations)
  - [*GetReportWidget*](#getreportwidget)
  - [*ListReportWidgets*](#listreportwidgets)
- [**Mutations**](#mutations)
  - [*CreateHardwareAsset*](#createhardwareasset)
  - [*UpdateHardwareAsset*](#updatehardwareasset)
  - [*DeleteHardwareAsset*](#deletehardwareasset)
  - [*CreateRack*](#createrack)
  - [*UpdateRack*](#updaterack)
  - [*DeleteRack*](#deleterack)
  - [*CreateSensorMetric*](#createsensormetric)
  - [*UpdateSensorMetric*](#updatesensormetric)
  - [*DeleteSensorMetric*](#deletesensormetric)
  - [*CreateZone*](#createzone)
  - [*UpdateZone*](#updatezone)
  - [*DeleteZone*](#deletezone)
  - [*CreatePresentation*](#createpresentation)
  - [*UpdatePresentation*](#updatepresentation)
  - [*DeletePresentation*](#deletepresentation)
  - [*CreateReportWidget*](#createreportwidget)
  - [*UpdateReportWidget*](#updatereportwidget)
  - [*DeleteReportWidget*](#deletereportwidget)

# Accessing the connector
A connector is a collection of Queries and Mutations. One SDK is generated for each connector - this SDK is generated for the connector `example`. You can find more information about connectors in the [Data Connect documentation](https://firebase.google.com/docs/data-connect#how-does).

You can use this generated SDK by importing from the package `@dataconnect/generated` as shown below. Both CommonJS and ESM imports are supported.

You can also follow the instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#set-client).

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
```

## Connecting to the local Emulator
By default, the connector will connect to the production service.

To connect to the emulator, you can use the following code.
You can also follow the emulator instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#instrument-clients).

```typescript
import { connectDataConnectEmulator, getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
connectDataConnectEmulator(dataConnect, 'localhost', 9399);
```

After it's initialized, you can call your Data Connect [queries](#queries) and [mutations](#mutations) from your generated SDK.

# Queries

There are two ways to execute a Data Connect Query using the generated Web SDK:
- Using a Query Reference function, which returns a `QueryRef`
  - The `QueryRef` can be used as an argument to `executeQuery()`, which will execute the Query and return a `QueryPromise`
- Using an action shortcut function, which returns a `QueryPromise`
  - Calling the action shortcut function will execute the Query and return a `QueryPromise`

The following is true for both the action shortcut function and the `QueryRef` function:
- The `QueryPromise` returned will resolve to the result of the Query once it has finished executing
- If the Query accepts arguments, both the action shortcut function and the `QueryRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Query
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each query. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-queries).

## GetHardwareAsset
You can execute the `GetHardwareAsset` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getHardwareAsset(vars: GetHardwareAssetVariables, options?: ExecuteQueryOptions): QueryPromise<GetHardwareAssetData, GetHardwareAssetVariables>;

interface GetHardwareAssetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetHardwareAssetVariables): QueryRef<GetHardwareAssetData, GetHardwareAssetVariables>;
}
export const getHardwareAssetRef: GetHardwareAssetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getHardwareAsset(dc: DataConnect, vars: GetHardwareAssetVariables, options?: ExecuteQueryOptions): QueryPromise<GetHardwareAssetData, GetHardwareAssetVariables>;

interface GetHardwareAssetRef {
  ...
  (dc: DataConnect, vars: GetHardwareAssetVariables): QueryRef<GetHardwareAssetData, GetHardwareAssetVariables>;
}
export const getHardwareAssetRef: GetHardwareAssetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getHardwareAssetRef:
```typescript
const name = getHardwareAssetRef.operationName;
console.log(name);
```

### Variables
The `GetHardwareAsset` query requires an argument of type `GetHardwareAssetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetHardwareAssetVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetHardwareAsset` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetHardwareAssetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetHardwareAssetData {
  hardwareAsset?: {
    assetTag: string;
    status: string;
    rack: {
      rackLabel: string;
    };
  };
}
```
### Using `GetHardwareAsset`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getHardwareAsset, GetHardwareAssetVariables } from '@dataconnect/generated';

// The `GetHardwareAsset` query requires an argument of type `GetHardwareAssetVariables`:
const getHardwareAssetVars: GetHardwareAssetVariables = {
  id: ..., 
};

// Call the `getHardwareAsset()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getHardwareAsset(getHardwareAssetVars);
// Variables can be defined inline as well.
const { data } = await getHardwareAsset({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getHardwareAsset(dataConnect, getHardwareAssetVars);

console.log(data.hardwareAsset);

// Or, you can use the `Promise` API.
getHardwareAsset(getHardwareAssetVars).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset);
});
```

### Using `GetHardwareAsset`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getHardwareAssetRef, GetHardwareAssetVariables } from '@dataconnect/generated';

// The `GetHardwareAsset` query requires an argument of type `GetHardwareAssetVariables`:
const getHardwareAssetVars: GetHardwareAssetVariables = {
  id: ..., 
};

// Call the `getHardwareAssetRef()` function to get a reference to the query.
const ref = getHardwareAssetRef(getHardwareAssetVars);
// Variables can be defined inline as well.
const ref = getHardwareAssetRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getHardwareAssetRef(dataConnect, getHardwareAssetVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.hardwareAsset);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset);
});
```

## ListHardwareAssets
You can execute the `ListHardwareAssets` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listHardwareAssets(options?: ExecuteQueryOptions): QueryPromise<ListHardwareAssetsData, undefined>;

interface ListHardwareAssetsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListHardwareAssetsData, undefined>;
}
export const listHardwareAssetsRef: ListHardwareAssetsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listHardwareAssets(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListHardwareAssetsData, undefined>;

interface ListHardwareAssetsRef {
  ...
  (dc: DataConnect): QueryRef<ListHardwareAssetsData, undefined>;
}
export const listHardwareAssetsRef: ListHardwareAssetsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listHardwareAssetsRef:
```typescript
const name = listHardwareAssetsRef.operationName;
console.log(name);
```

### Variables
The `ListHardwareAssets` query has no variables.
### Return Type
Recall that executing the `ListHardwareAssets` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListHardwareAssetsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListHardwareAssetsData {
  hardwareAssets: ({
    assetTag: string;
    status: string;
  })[];
}
```
### Using `ListHardwareAssets`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listHardwareAssets } from '@dataconnect/generated';


// Call the `listHardwareAssets()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listHardwareAssets();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listHardwareAssets(dataConnect);

console.log(data.hardwareAssets);

// Or, you can use the `Promise` API.
listHardwareAssets().then((response) => {
  const data = response.data;
  console.log(data.hardwareAssets);
});
```

### Using `ListHardwareAssets`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listHardwareAssetsRef } from '@dataconnect/generated';


// Call the `listHardwareAssetsRef()` function to get a reference to the query.
const ref = listHardwareAssetsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listHardwareAssetsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.hardwareAssets);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.hardwareAssets);
});
```

## GetRack
You can execute the `GetRack` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getRack(vars: GetRackVariables, options?: ExecuteQueryOptions): QueryPromise<GetRackData, GetRackVariables>;

interface GetRackRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetRackVariables): QueryRef<GetRackData, GetRackVariables>;
}
export const getRackRef: GetRackRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getRack(dc: DataConnect, vars: GetRackVariables, options?: ExecuteQueryOptions): QueryPromise<GetRackData, GetRackVariables>;

interface GetRackRef {
  ...
  (dc: DataConnect, vars: GetRackVariables): QueryRef<GetRackData, GetRackVariables>;
}
export const getRackRef: GetRackRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getRackRef:
```typescript
const name = getRackRef.operationName;
console.log(name);
```

### Variables
The `GetRack` query requires an argument of type `GetRackVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetRackVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetRack` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetRackData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetRackData {
  rack?: {
    rackLabel: string;
    currentPowerLoad: number;
  };
}
```
### Using `GetRack`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getRack, GetRackVariables } from '@dataconnect/generated';

// The `GetRack` query requires an argument of type `GetRackVariables`:
const getRackVars: GetRackVariables = {
  id: ..., 
};

// Call the `getRack()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getRack(getRackVars);
// Variables can be defined inline as well.
const { data } = await getRack({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getRack(dataConnect, getRackVars);

console.log(data.rack);

// Or, you can use the `Promise` API.
getRack(getRackVars).then((response) => {
  const data = response.data;
  console.log(data.rack);
});
```

### Using `GetRack`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getRackRef, GetRackVariables } from '@dataconnect/generated';

// The `GetRack` query requires an argument of type `GetRackVariables`:
const getRackVars: GetRackVariables = {
  id: ..., 
};

// Call the `getRackRef()` function to get a reference to the query.
const ref = getRackRef(getRackVars);
// Variables can be defined inline as well.
const ref = getRackRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getRackRef(dataConnect, getRackVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.rack);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.rack);
});
```

## ListRacks
You can execute the `ListRacks` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listRacks(options?: ExecuteQueryOptions): QueryPromise<ListRacksData, undefined>;

interface ListRacksRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListRacksData, undefined>;
}
export const listRacksRef: ListRacksRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listRacks(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListRacksData, undefined>;

interface ListRacksRef {
  ...
  (dc: DataConnect): QueryRef<ListRacksData, undefined>;
}
export const listRacksRef: ListRacksRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listRacksRef:
```typescript
const name = listRacksRef.operationName;
console.log(name);
```

### Variables
The `ListRacks` query has no variables.
### Return Type
Recall that executing the `ListRacks` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListRacksData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListRacksData {
  racks: ({
    rackLabel: string;
    currentPowerLoad: number;
  })[];
}
```
### Using `ListRacks`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listRacks } from '@dataconnect/generated';


// Call the `listRacks()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listRacks();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listRacks(dataConnect);

console.log(data.racks);

// Or, you can use the `Promise` API.
listRacks().then((response) => {
  const data = response.data;
  console.log(data.racks);
});
```

### Using `ListRacks`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listRacksRef } from '@dataconnect/generated';


// Call the `listRacksRef()` function to get a reference to the query.
const ref = listRacksRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listRacksRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.racks);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.racks);
});
```

## GetSensorMetric
You can execute the `GetSensorMetric` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getSensorMetric(vars: GetSensorMetricVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorMetricData, GetSensorMetricVariables>;

interface GetSensorMetricRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetSensorMetricVariables): QueryRef<GetSensorMetricData, GetSensorMetricVariables>;
}
export const getSensorMetricRef: GetSensorMetricRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getSensorMetric(dc: DataConnect, vars: GetSensorMetricVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorMetricData, GetSensorMetricVariables>;

interface GetSensorMetricRef {
  ...
  (dc: DataConnect, vars: GetSensorMetricVariables): QueryRef<GetSensorMetricData, GetSensorMetricVariables>;
}
export const getSensorMetricRef: GetSensorMetricRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getSensorMetricRef:
```typescript
const name = getSensorMetricRef.operationName;
console.log(name);
```

### Variables
The `GetSensorMetric` query requires an argument of type `GetSensorMetricVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetSensorMetricVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetSensorMetric` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetSensorMetricData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetSensorMetricData {
  sensorMetric?: {
    metricType: string;
    value: number;
    timestamp: TimestampString;
  };
}
```
### Using `GetSensorMetric`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getSensorMetric, GetSensorMetricVariables } from '@dataconnect/generated';

// The `GetSensorMetric` query requires an argument of type `GetSensorMetricVariables`:
const getSensorMetricVars: GetSensorMetricVariables = {
  id: ..., 
};

// Call the `getSensorMetric()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getSensorMetric(getSensorMetricVars);
// Variables can be defined inline as well.
const { data } = await getSensorMetric({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getSensorMetric(dataConnect, getSensorMetricVars);

console.log(data.sensorMetric);

// Or, you can use the `Promise` API.
getSensorMetric(getSensorMetricVars).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric);
});
```

### Using `GetSensorMetric`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getSensorMetricRef, GetSensorMetricVariables } from '@dataconnect/generated';

// The `GetSensorMetric` query requires an argument of type `GetSensorMetricVariables`:
const getSensorMetricVars: GetSensorMetricVariables = {
  id: ..., 
};

// Call the `getSensorMetricRef()` function to get a reference to the query.
const ref = getSensorMetricRef(getSensorMetricVars);
// Variables can be defined inline as well.
const ref = getSensorMetricRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getSensorMetricRef(dataConnect, getSensorMetricVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.sensorMetric);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric);
});
```

## ListSensorMetrics
You can execute the `ListSensorMetrics` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listSensorMetrics(options?: ExecuteQueryOptions): QueryPromise<ListSensorMetricsData, undefined>;

interface ListSensorMetricsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListSensorMetricsData, undefined>;
}
export const listSensorMetricsRef: ListSensorMetricsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listSensorMetrics(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListSensorMetricsData, undefined>;

interface ListSensorMetricsRef {
  ...
  (dc: DataConnect): QueryRef<ListSensorMetricsData, undefined>;
}
export const listSensorMetricsRef: ListSensorMetricsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listSensorMetricsRef:
```typescript
const name = listSensorMetricsRef.operationName;
console.log(name);
```

### Variables
The `ListSensorMetrics` query has no variables.
### Return Type
Recall that executing the `ListSensorMetrics` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListSensorMetricsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListSensorMetricsData {
  sensorMetrics: ({
    metricType: string;
    value: number;
  })[];
}
```
### Using `ListSensorMetrics`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listSensorMetrics } from '@dataconnect/generated';


// Call the `listSensorMetrics()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listSensorMetrics();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listSensorMetrics(dataConnect);

console.log(data.sensorMetrics);

// Or, you can use the `Promise` API.
listSensorMetrics().then((response) => {
  const data = response.data;
  console.log(data.sensorMetrics);
});
```

### Using `ListSensorMetrics`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listSensorMetricsRef } from '@dataconnect/generated';


// Call the `listSensorMetricsRef()` function to get a reference to the query.
const ref = listSensorMetricsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listSensorMetricsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.sensorMetrics);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.sensorMetrics);
});
```

## GetZone
You can execute the `GetZone` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getZone(vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;

interface GetZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
}
export const getZoneRef: GetZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getZone(dc: DataConnect, vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;

interface GetZoneRef {
  ...
  (dc: DataConnect, vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
}
export const getZoneRef: GetZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getZoneRef:
```typescript
const name = getZoneRef.operationName;
console.log(name);
```

### Variables
The `GetZone` query requires an argument of type `GetZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetZoneVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetZone` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetZoneData {
  zone?: {
    zoneName: string;
    coolingType: string;
  };
}
```
### Using `GetZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getZone, GetZoneVariables } from '@dataconnect/generated';

// The `GetZone` query requires an argument of type `GetZoneVariables`:
const getZoneVars: GetZoneVariables = {
  id: ..., 
};

// Call the `getZone()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getZone(getZoneVars);
// Variables can be defined inline as well.
const { data } = await getZone({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getZone(dataConnect, getZoneVars);

console.log(data.zone);

// Or, you can use the `Promise` API.
getZone(getZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone);
});
```

### Using `GetZone`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getZoneRef, GetZoneVariables } from '@dataconnect/generated';

// The `GetZone` query requires an argument of type `GetZoneVariables`:
const getZoneVars: GetZoneVariables = {
  id: ..., 
};

// Call the `getZoneRef()` function to get a reference to the query.
const ref = getZoneRef(getZoneVars);
// Variables can be defined inline as well.
const ref = getZoneRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getZoneRef(dataConnect, getZoneVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.zone);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.zone);
});
```

## ListZones
You can execute the `ListZones` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listZones(options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;

interface ListZonesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListZonesData, undefined>;
}
export const listZonesRef: ListZonesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listZones(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;

interface ListZonesRef {
  ...
  (dc: DataConnect): QueryRef<ListZonesData, undefined>;
}
export const listZonesRef: ListZonesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listZonesRef:
```typescript
const name = listZonesRef.operationName;
console.log(name);
```

### Variables
The `ListZones` query has no variables.
### Return Type
Recall that executing the `ListZones` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListZonesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListZonesData {
  zones: ({
    zoneName: string;
    coolingType: string;
  })[];
}
```
### Using `ListZones`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listZones } from '@dataconnect/generated';


// Call the `listZones()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listZones();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listZones(dataConnect);

console.log(data.zones);

// Or, you can use the `Promise` API.
listZones().then((response) => {
  const data = response.data;
  console.log(data.zones);
});
```

### Using `ListZones`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listZonesRef } from '@dataconnect/generated';


// Call the `listZonesRef()` function to get a reference to the query.
const ref = listZonesRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listZonesRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.zones);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.zones);
});
```

## GetPresentation
You can execute the `GetPresentation` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getPresentation(vars: GetPresentationVariables, options?: ExecuteQueryOptions): QueryPromise<GetPresentationData, GetPresentationVariables>;

interface GetPresentationRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetPresentationVariables): QueryRef<GetPresentationData, GetPresentationVariables>;
}
export const getPresentationRef: GetPresentationRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getPresentation(dc: DataConnect, vars: GetPresentationVariables, options?: ExecuteQueryOptions): QueryPromise<GetPresentationData, GetPresentationVariables>;

interface GetPresentationRef {
  ...
  (dc: DataConnect, vars: GetPresentationVariables): QueryRef<GetPresentationData, GetPresentationVariables>;
}
export const getPresentationRef: GetPresentationRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getPresentationRef:
```typescript
const name = getPresentationRef.operationName;
console.log(name);
```

### Variables
The `GetPresentation` query requires an argument of type `GetPresentationVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetPresentationVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetPresentation` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetPresentationData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetPresentationData {
  presentation?: {
    title: string;
    createdBy: string;
  };
}
```
### Using `GetPresentation`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getPresentation, GetPresentationVariables } from '@dataconnect/generated';

// The `GetPresentation` query requires an argument of type `GetPresentationVariables`:
const getPresentationVars: GetPresentationVariables = {
  id: ..., 
};

// Call the `getPresentation()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getPresentation(getPresentationVars);
// Variables can be defined inline as well.
const { data } = await getPresentation({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getPresentation(dataConnect, getPresentationVars);

console.log(data.presentation);

// Or, you can use the `Promise` API.
getPresentation(getPresentationVars).then((response) => {
  const data = response.data;
  console.log(data.presentation);
});
```

### Using `GetPresentation`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getPresentationRef, GetPresentationVariables } from '@dataconnect/generated';

// The `GetPresentation` query requires an argument of type `GetPresentationVariables`:
const getPresentationVars: GetPresentationVariables = {
  id: ..., 
};

// Call the `getPresentationRef()` function to get a reference to the query.
const ref = getPresentationRef(getPresentationVars);
// Variables can be defined inline as well.
const ref = getPresentationRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getPresentationRef(dataConnect, getPresentationVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.presentation);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.presentation);
});
```

## ListPresentations
You can execute the `ListPresentations` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listPresentations(options?: ExecuteQueryOptions): QueryPromise<ListPresentationsData, undefined>;

interface ListPresentationsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListPresentationsData, undefined>;
}
export const listPresentationsRef: ListPresentationsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listPresentations(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListPresentationsData, undefined>;

interface ListPresentationsRef {
  ...
  (dc: DataConnect): QueryRef<ListPresentationsData, undefined>;
}
export const listPresentationsRef: ListPresentationsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listPresentationsRef:
```typescript
const name = listPresentationsRef.operationName;
console.log(name);
```

### Variables
The `ListPresentations` query has no variables.
### Return Type
Recall that executing the `ListPresentations` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListPresentationsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListPresentationsData {
  presentations: ({
    title: string;
    slideOrder?: number | null;
  })[];
}
```
### Using `ListPresentations`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listPresentations } from '@dataconnect/generated';


// Call the `listPresentations()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listPresentations();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listPresentations(dataConnect);

console.log(data.presentations);

// Or, you can use the `Promise` API.
listPresentations().then((response) => {
  const data = response.data;
  console.log(data.presentations);
});
```

### Using `ListPresentations`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listPresentationsRef } from '@dataconnect/generated';


// Call the `listPresentationsRef()` function to get a reference to the query.
const ref = listPresentationsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listPresentationsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.presentations);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.presentations);
});
```

## GetReportWidget
You can execute the `GetReportWidget` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getReportWidget(vars: GetReportWidgetVariables, options?: ExecuteQueryOptions): QueryPromise<GetReportWidgetData, GetReportWidgetVariables>;

interface GetReportWidgetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetReportWidgetVariables): QueryRef<GetReportWidgetData, GetReportWidgetVariables>;
}
export const getReportWidgetRef: GetReportWidgetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getReportWidget(dc: DataConnect, vars: GetReportWidgetVariables, options?: ExecuteQueryOptions): QueryPromise<GetReportWidgetData, GetReportWidgetVariables>;

interface GetReportWidgetRef {
  ...
  (dc: DataConnect, vars: GetReportWidgetVariables): QueryRef<GetReportWidgetData, GetReportWidgetVariables>;
}
export const getReportWidgetRef: GetReportWidgetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getReportWidgetRef:
```typescript
const name = getReportWidgetRef.operationName;
console.log(name);
```

### Variables
The `GetReportWidget` query requires an argument of type `GetReportWidgetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetReportWidgetVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetReportWidget` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetReportWidgetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetReportWidgetData {
  reportWidget?: {
    widgetType: string;
    presentation: {
      title: string;
    };
  };
}
```
### Using `GetReportWidget`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getReportWidget, GetReportWidgetVariables } from '@dataconnect/generated';

// The `GetReportWidget` query requires an argument of type `GetReportWidgetVariables`:
const getReportWidgetVars: GetReportWidgetVariables = {
  id: ..., 
};

// Call the `getReportWidget()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getReportWidget(getReportWidgetVars);
// Variables can be defined inline as well.
const { data } = await getReportWidget({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getReportWidget(dataConnect, getReportWidgetVars);

console.log(data.reportWidget);

// Or, you can use the `Promise` API.
getReportWidget(getReportWidgetVars).then((response) => {
  const data = response.data;
  console.log(data.reportWidget);
});
```

### Using `GetReportWidget`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getReportWidgetRef, GetReportWidgetVariables } from '@dataconnect/generated';

// The `GetReportWidget` query requires an argument of type `GetReportWidgetVariables`:
const getReportWidgetVars: GetReportWidgetVariables = {
  id: ..., 
};

// Call the `getReportWidgetRef()` function to get a reference to the query.
const ref = getReportWidgetRef(getReportWidgetVars);
// Variables can be defined inline as well.
const ref = getReportWidgetRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getReportWidgetRef(dataConnect, getReportWidgetVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.reportWidget);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.reportWidget);
});
```

## ListReportWidgets
You can execute the `ListReportWidgets` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listReportWidgets(options?: ExecuteQueryOptions): QueryPromise<ListReportWidgetsData, undefined>;

interface ListReportWidgetsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListReportWidgetsData, undefined>;
}
export const listReportWidgetsRef: ListReportWidgetsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listReportWidgets(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListReportWidgetsData, undefined>;

interface ListReportWidgetsRef {
  ...
  (dc: DataConnect): QueryRef<ListReportWidgetsData, undefined>;
}
export const listReportWidgetsRef: ListReportWidgetsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listReportWidgetsRef:
```typescript
const name = listReportWidgetsRef.operationName;
console.log(name);
```

### Variables
The `ListReportWidgets` query has no variables.
### Return Type
Recall that executing the `ListReportWidgets` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListReportWidgetsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListReportWidgetsData {
  reportWidgets: ({
    widgetType: string;
  })[];
}
```
### Using `ListReportWidgets`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listReportWidgets } from '@dataconnect/generated';


// Call the `listReportWidgets()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listReportWidgets();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listReportWidgets(dataConnect);

console.log(data.reportWidgets);

// Or, you can use the `Promise` API.
listReportWidgets().then((response) => {
  const data = response.data;
  console.log(data.reportWidgets);
});
```

### Using `ListReportWidgets`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listReportWidgetsRef } from '@dataconnect/generated';


// Call the `listReportWidgetsRef()` function to get a reference to the query.
const ref = listReportWidgetsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listReportWidgetsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.reportWidgets);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.reportWidgets);
});
```

# Mutations

There are two ways to execute a Data Connect Mutation using the generated Web SDK:
- Using a Mutation Reference function, which returns a `MutationRef`
  - The `MutationRef` can be used as an argument to `executeMutation()`, which will execute the Mutation and return a `MutationPromise`
- Using an action shortcut function, which returns a `MutationPromise`
  - Calling the action shortcut function will execute the Mutation and return a `MutationPromise`

The following is true for both the action shortcut function and the `MutationRef` function:
- The `MutationPromise` returned will resolve to the result of the Mutation once it has finished executing
- If the Mutation accepts arguments, both the action shortcut function and the `MutationRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Mutation
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each mutation. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-mutations).

## CreateHardwareAsset
You can execute the `CreateHardwareAsset` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createHardwareAsset(vars: CreateHardwareAssetVariables): MutationPromise<CreateHardwareAssetData, CreateHardwareAssetVariables>;

interface CreateHardwareAssetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateHardwareAssetVariables): MutationRef<CreateHardwareAssetData, CreateHardwareAssetVariables>;
}
export const createHardwareAssetRef: CreateHardwareAssetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createHardwareAsset(dc: DataConnect, vars: CreateHardwareAssetVariables): MutationPromise<CreateHardwareAssetData, CreateHardwareAssetVariables>;

interface CreateHardwareAssetRef {
  ...
  (dc: DataConnect, vars: CreateHardwareAssetVariables): MutationRef<CreateHardwareAssetData, CreateHardwareAssetVariables>;
}
export const createHardwareAssetRef: CreateHardwareAssetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createHardwareAssetRef:
```typescript
const name = createHardwareAssetRef.operationName;
console.log(name);
```

### Variables
The `CreateHardwareAsset` mutation requires an argument of type `CreateHardwareAssetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateHardwareAssetVariables {
  assetTag: string;
  status: string;
  rackId: UUIDString;
}
```
### Return Type
Recall that executing the `CreateHardwareAsset` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateHardwareAssetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateHardwareAssetData {
  hardwareAsset_insert: HardwareAsset_Key;
}
```
### Using `CreateHardwareAsset`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createHardwareAsset, CreateHardwareAssetVariables } from '@dataconnect/generated';

// The `CreateHardwareAsset` mutation requires an argument of type `CreateHardwareAssetVariables`:
const createHardwareAssetVars: CreateHardwareAssetVariables = {
  assetTag: ..., 
  status: ..., 
  rackId: ..., 
};

// Call the `createHardwareAsset()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createHardwareAsset(createHardwareAssetVars);
// Variables can be defined inline as well.
const { data } = await createHardwareAsset({ assetTag: ..., status: ..., rackId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createHardwareAsset(dataConnect, createHardwareAssetVars);

console.log(data.hardwareAsset_insert);

// Or, you can use the `Promise` API.
createHardwareAsset(createHardwareAssetVars).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset_insert);
});
```

### Using `CreateHardwareAsset`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createHardwareAssetRef, CreateHardwareAssetVariables } from '@dataconnect/generated';

// The `CreateHardwareAsset` mutation requires an argument of type `CreateHardwareAssetVariables`:
const createHardwareAssetVars: CreateHardwareAssetVariables = {
  assetTag: ..., 
  status: ..., 
  rackId: ..., 
};

// Call the `createHardwareAssetRef()` function to get a reference to the mutation.
const ref = createHardwareAssetRef(createHardwareAssetVars);
// Variables can be defined inline as well.
const ref = createHardwareAssetRef({ assetTag: ..., status: ..., rackId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createHardwareAssetRef(dataConnect, createHardwareAssetVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.hardwareAsset_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset_insert);
});
```

## UpdateHardwareAsset
You can execute the `UpdateHardwareAsset` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateHardwareAsset(vars: UpdateHardwareAssetVariables): MutationPromise<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;

interface UpdateHardwareAssetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateHardwareAssetVariables): MutationRef<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;
}
export const updateHardwareAssetRef: UpdateHardwareAssetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateHardwareAsset(dc: DataConnect, vars: UpdateHardwareAssetVariables): MutationPromise<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;

interface UpdateHardwareAssetRef {
  ...
  (dc: DataConnect, vars: UpdateHardwareAssetVariables): MutationRef<UpdateHardwareAssetData, UpdateHardwareAssetVariables>;
}
export const updateHardwareAssetRef: UpdateHardwareAssetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateHardwareAssetRef:
```typescript
const name = updateHardwareAssetRef.operationName;
console.log(name);
```

### Variables
The `UpdateHardwareAsset` mutation requires an argument of type `UpdateHardwareAssetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateHardwareAssetVariables {
  id: UUIDString;
  status: string;
}
```
### Return Type
Recall that executing the `UpdateHardwareAsset` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateHardwareAssetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateHardwareAssetData {
  hardwareAsset_update?: HardwareAsset_Key | null;
}
```
### Using `UpdateHardwareAsset`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateHardwareAsset, UpdateHardwareAssetVariables } from '@dataconnect/generated';

// The `UpdateHardwareAsset` mutation requires an argument of type `UpdateHardwareAssetVariables`:
const updateHardwareAssetVars: UpdateHardwareAssetVariables = {
  id: ..., 
  status: ..., 
};

// Call the `updateHardwareAsset()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateHardwareAsset(updateHardwareAssetVars);
// Variables can be defined inline as well.
const { data } = await updateHardwareAsset({ id: ..., status: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateHardwareAsset(dataConnect, updateHardwareAssetVars);

console.log(data.hardwareAsset_update);

// Or, you can use the `Promise` API.
updateHardwareAsset(updateHardwareAssetVars).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset_update);
});
```

### Using `UpdateHardwareAsset`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateHardwareAssetRef, UpdateHardwareAssetVariables } from '@dataconnect/generated';

// The `UpdateHardwareAsset` mutation requires an argument of type `UpdateHardwareAssetVariables`:
const updateHardwareAssetVars: UpdateHardwareAssetVariables = {
  id: ..., 
  status: ..., 
};

// Call the `updateHardwareAssetRef()` function to get a reference to the mutation.
const ref = updateHardwareAssetRef(updateHardwareAssetVars);
// Variables can be defined inline as well.
const ref = updateHardwareAssetRef({ id: ..., status: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateHardwareAssetRef(dataConnect, updateHardwareAssetVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.hardwareAsset_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset_update);
});
```

## DeleteHardwareAsset
You can execute the `DeleteHardwareAsset` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteHardwareAsset(vars: DeleteHardwareAssetVariables): MutationPromise<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;

interface DeleteHardwareAssetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteHardwareAssetVariables): MutationRef<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;
}
export const deleteHardwareAssetRef: DeleteHardwareAssetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteHardwareAsset(dc: DataConnect, vars: DeleteHardwareAssetVariables): MutationPromise<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;

interface DeleteHardwareAssetRef {
  ...
  (dc: DataConnect, vars: DeleteHardwareAssetVariables): MutationRef<DeleteHardwareAssetData, DeleteHardwareAssetVariables>;
}
export const deleteHardwareAssetRef: DeleteHardwareAssetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteHardwareAssetRef:
```typescript
const name = deleteHardwareAssetRef.operationName;
console.log(name);
```

### Variables
The `DeleteHardwareAsset` mutation requires an argument of type `DeleteHardwareAssetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteHardwareAssetVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteHardwareAsset` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteHardwareAssetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteHardwareAssetData {
  hardwareAsset_delete?: HardwareAsset_Key | null;
}
```
### Using `DeleteHardwareAsset`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteHardwareAsset, DeleteHardwareAssetVariables } from '@dataconnect/generated';

// The `DeleteHardwareAsset` mutation requires an argument of type `DeleteHardwareAssetVariables`:
const deleteHardwareAssetVars: DeleteHardwareAssetVariables = {
  id: ..., 
};

// Call the `deleteHardwareAsset()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteHardwareAsset(deleteHardwareAssetVars);
// Variables can be defined inline as well.
const { data } = await deleteHardwareAsset({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteHardwareAsset(dataConnect, deleteHardwareAssetVars);

console.log(data.hardwareAsset_delete);

// Or, you can use the `Promise` API.
deleteHardwareAsset(deleteHardwareAssetVars).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset_delete);
});
```

### Using `DeleteHardwareAsset`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteHardwareAssetRef, DeleteHardwareAssetVariables } from '@dataconnect/generated';

// The `DeleteHardwareAsset` mutation requires an argument of type `DeleteHardwareAssetVariables`:
const deleteHardwareAssetVars: DeleteHardwareAssetVariables = {
  id: ..., 
};

// Call the `deleteHardwareAssetRef()` function to get a reference to the mutation.
const ref = deleteHardwareAssetRef(deleteHardwareAssetVars);
// Variables can be defined inline as well.
const ref = deleteHardwareAssetRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteHardwareAssetRef(dataConnect, deleteHardwareAssetVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.hardwareAsset_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.hardwareAsset_delete);
});
```

## CreateRack
You can execute the `CreateRack` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createRack(vars: CreateRackVariables): MutationPromise<CreateRackData, CreateRackVariables>;

interface CreateRackRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateRackVariables): MutationRef<CreateRackData, CreateRackVariables>;
}
export const createRackRef: CreateRackRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createRack(dc: DataConnect, vars: CreateRackVariables): MutationPromise<CreateRackData, CreateRackVariables>;

interface CreateRackRef {
  ...
  (dc: DataConnect, vars: CreateRackVariables): MutationRef<CreateRackData, CreateRackVariables>;
}
export const createRackRef: CreateRackRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createRackRef:
```typescript
const name = createRackRef.operationName;
console.log(name);
```

### Variables
The `CreateRack` mutation requires an argument of type `CreateRackVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateRackVariables {
  rackLabel: string;
  currentPowerLoad: number;
  zoneId: UUIDString;
}
```
### Return Type
Recall that executing the `CreateRack` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateRackData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateRackData {
  rack_insert: Rack_Key;
}
```
### Using `CreateRack`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createRack, CreateRackVariables } from '@dataconnect/generated';

// The `CreateRack` mutation requires an argument of type `CreateRackVariables`:
const createRackVars: CreateRackVariables = {
  rackLabel: ..., 
  currentPowerLoad: ..., 
  zoneId: ..., 
};

// Call the `createRack()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createRack(createRackVars);
// Variables can be defined inline as well.
const { data } = await createRack({ rackLabel: ..., currentPowerLoad: ..., zoneId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createRack(dataConnect, createRackVars);

console.log(data.rack_insert);

// Or, you can use the `Promise` API.
createRack(createRackVars).then((response) => {
  const data = response.data;
  console.log(data.rack_insert);
});
```

### Using `CreateRack`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createRackRef, CreateRackVariables } from '@dataconnect/generated';

// The `CreateRack` mutation requires an argument of type `CreateRackVariables`:
const createRackVars: CreateRackVariables = {
  rackLabel: ..., 
  currentPowerLoad: ..., 
  zoneId: ..., 
};

// Call the `createRackRef()` function to get a reference to the mutation.
const ref = createRackRef(createRackVars);
// Variables can be defined inline as well.
const ref = createRackRef({ rackLabel: ..., currentPowerLoad: ..., zoneId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createRackRef(dataConnect, createRackVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.rack_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.rack_insert);
});
```

## UpdateRack
You can execute the `UpdateRack` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateRack(vars: UpdateRackVariables): MutationPromise<UpdateRackData, UpdateRackVariables>;

interface UpdateRackRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateRackVariables): MutationRef<UpdateRackData, UpdateRackVariables>;
}
export const updateRackRef: UpdateRackRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateRack(dc: DataConnect, vars: UpdateRackVariables): MutationPromise<UpdateRackData, UpdateRackVariables>;

interface UpdateRackRef {
  ...
  (dc: DataConnect, vars: UpdateRackVariables): MutationRef<UpdateRackData, UpdateRackVariables>;
}
export const updateRackRef: UpdateRackRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateRackRef:
```typescript
const name = updateRackRef.operationName;
console.log(name);
```

### Variables
The `UpdateRack` mutation requires an argument of type `UpdateRackVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateRackVariables {
  id: UUIDString;
  currentPowerLoad: number;
}
```
### Return Type
Recall that executing the `UpdateRack` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateRackData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateRackData {
  rack_update?: Rack_Key | null;
}
```
### Using `UpdateRack`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateRack, UpdateRackVariables } from '@dataconnect/generated';

// The `UpdateRack` mutation requires an argument of type `UpdateRackVariables`:
const updateRackVars: UpdateRackVariables = {
  id: ..., 
  currentPowerLoad: ..., 
};

// Call the `updateRack()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateRack(updateRackVars);
// Variables can be defined inline as well.
const { data } = await updateRack({ id: ..., currentPowerLoad: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateRack(dataConnect, updateRackVars);

console.log(data.rack_update);

// Or, you can use the `Promise` API.
updateRack(updateRackVars).then((response) => {
  const data = response.data;
  console.log(data.rack_update);
});
```

### Using `UpdateRack`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateRackRef, UpdateRackVariables } from '@dataconnect/generated';

// The `UpdateRack` mutation requires an argument of type `UpdateRackVariables`:
const updateRackVars: UpdateRackVariables = {
  id: ..., 
  currentPowerLoad: ..., 
};

// Call the `updateRackRef()` function to get a reference to the mutation.
const ref = updateRackRef(updateRackVars);
// Variables can be defined inline as well.
const ref = updateRackRef({ id: ..., currentPowerLoad: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateRackRef(dataConnect, updateRackVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.rack_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.rack_update);
});
```

## DeleteRack
You can execute the `DeleteRack` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteRack(vars: DeleteRackVariables): MutationPromise<DeleteRackData, DeleteRackVariables>;

interface DeleteRackRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteRackVariables): MutationRef<DeleteRackData, DeleteRackVariables>;
}
export const deleteRackRef: DeleteRackRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteRack(dc: DataConnect, vars: DeleteRackVariables): MutationPromise<DeleteRackData, DeleteRackVariables>;

interface DeleteRackRef {
  ...
  (dc: DataConnect, vars: DeleteRackVariables): MutationRef<DeleteRackData, DeleteRackVariables>;
}
export const deleteRackRef: DeleteRackRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteRackRef:
```typescript
const name = deleteRackRef.operationName;
console.log(name);
```

### Variables
The `DeleteRack` mutation requires an argument of type `DeleteRackVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteRackVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteRack` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteRackData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteRackData {
  rack_delete?: Rack_Key | null;
}
```
### Using `DeleteRack`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteRack, DeleteRackVariables } from '@dataconnect/generated';

// The `DeleteRack` mutation requires an argument of type `DeleteRackVariables`:
const deleteRackVars: DeleteRackVariables = {
  id: ..., 
};

// Call the `deleteRack()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteRack(deleteRackVars);
// Variables can be defined inline as well.
const { data } = await deleteRack({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteRack(dataConnect, deleteRackVars);

console.log(data.rack_delete);

// Or, you can use the `Promise` API.
deleteRack(deleteRackVars).then((response) => {
  const data = response.data;
  console.log(data.rack_delete);
});
```

### Using `DeleteRack`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteRackRef, DeleteRackVariables } from '@dataconnect/generated';

// The `DeleteRack` mutation requires an argument of type `DeleteRackVariables`:
const deleteRackVars: DeleteRackVariables = {
  id: ..., 
};

// Call the `deleteRackRef()` function to get a reference to the mutation.
const ref = deleteRackRef(deleteRackVars);
// Variables can be defined inline as well.
const ref = deleteRackRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteRackRef(dataConnect, deleteRackVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.rack_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.rack_delete);
});
```

## CreateSensorMetric
You can execute the `CreateSensorMetric` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createSensorMetric(vars: CreateSensorMetricVariables): MutationPromise<CreateSensorMetricData, CreateSensorMetricVariables>;

interface CreateSensorMetricRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateSensorMetricVariables): MutationRef<CreateSensorMetricData, CreateSensorMetricVariables>;
}
export const createSensorMetricRef: CreateSensorMetricRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createSensorMetric(dc: DataConnect, vars: CreateSensorMetricVariables): MutationPromise<CreateSensorMetricData, CreateSensorMetricVariables>;

interface CreateSensorMetricRef {
  ...
  (dc: DataConnect, vars: CreateSensorMetricVariables): MutationRef<CreateSensorMetricData, CreateSensorMetricVariables>;
}
export const createSensorMetricRef: CreateSensorMetricRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createSensorMetricRef:
```typescript
const name = createSensorMetricRef.operationName;
console.log(name);
```

### Variables
The `CreateSensorMetric` mutation requires an argument of type `CreateSensorMetricVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateSensorMetricVariables {
  metricType: string;
  value: number;
  rackId: UUIDString;
}
```
### Return Type
Recall that executing the `CreateSensorMetric` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateSensorMetricData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateSensorMetricData {
  sensorMetric_insert: SensorMetric_Key;
}
```
### Using `CreateSensorMetric`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createSensorMetric, CreateSensorMetricVariables } from '@dataconnect/generated';

// The `CreateSensorMetric` mutation requires an argument of type `CreateSensorMetricVariables`:
const createSensorMetricVars: CreateSensorMetricVariables = {
  metricType: ..., 
  value: ..., 
  rackId: ..., 
};

// Call the `createSensorMetric()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createSensorMetric(createSensorMetricVars);
// Variables can be defined inline as well.
const { data } = await createSensorMetric({ metricType: ..., value: ..., rackId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createSensorMetric(dataConnect, createSensorMetricVars);

console.log(data.sensorMetric_insert);

// Or, you can use the `Promise` API.
createSensorMetric(createSensorMetricVars).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric_insert);
});
```

### Using `CreateSensorMetric`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createSensorMetricRef, CreateSensorMetricVariables } from '@dataconnect/generated';

// The `CreateSensorMetric` mutation requires an argument of type `CreateSensorMetricVariables`:
const createSensorMetricVars: CreateSensorMetricVariables = {
  metricType: ..., 
  value: ..., 
  rackId: ..., 
};

// Call the `createSensorMetricRef()` function to get a reference to the mutation.
const ref = createSensorMetricRef(createSensorMetricVars);
// Variables can be defined inline as well.
const ref = createSensorMetricRef({ metricType: ..., value: ..., rackId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createSensorMetricRef(dataConnect, createSensorMetricVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.sensorMetric_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric_insert);
});
```

## UpdateSensorMetric
You can execute the `UpdateSensorMetric` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateSensorMetric(vars: UpdateSensorMetricVariables): MutationPromise<UpdateSensorMetricData, UpdateSensorMetricVariables>;

interface UpdateSensorMetricRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateSensorMetricVariables): MutationRef<UpdateSensorMetricData, UpdateSensorMetricVariables>;
}
export const updateSensorMetricRef: UpdateSensorMetricRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateSensorMetric(dc: DataConnect, vars: UpdateSensorMetricVariables): MutationPromise<UpdateSensorMetricData, UpdateSensorMetricVariables>;

interface UpdateSensorMetricRef {
  ...
  (dc: DataConnect, vars: UpdateSensorMetricVariables): MutationRef<UpdateSensorMetricData, UpdateSensorMetricVariables>;
}
export const updateSensorMetricRef: UpdateSensorMetricRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateSensorMetricRef:
```typescript
const name = updateSensorMetricRef.operationName;
console.log(name);
```

### Variables
The `UpdateSensorMetric` mutation requires an argument of type `UpdateSensorMetricVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateSensorMetricVariables {
  id: UUIDString;
  value: number;
}
```
### Return Type
Recall that executing the `UpdateSensorMetric` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateSensorMetricData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateSensorMetricData {
  sensorMetric_update?: SensorMetric_Key | null;
}
```
### Using `UpdateSensorMetric`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateSensorMetric, UpdateSensorMetricVariables } from '@dataconnect/generated';

// The `UpdateSensorMetric` mutation requires an argument of type `UpdateSensorMetricVariables`:
const updateSensorMetricVars: UpdateSensorMetricVariables = {
  id: ..., 
  value: ..., 
};

// Call the `updateSensorMetric()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateSensorMetric(updateSensorMetricVars);
// Variables can be defined inline as well.
const { data } = await updateSensorMetric({ id: ..., value: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateSensorMetric(dataConnect, updateSensorMetricVars);

console.log(data.sensorMetric_update);

// Or, you can use the `Promise` API.
updateSensorMetric(updateSensorMetricVars).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric_update);
});
```

### Using `UpdateSensorMetric`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateSensorMetricRef, UpdateSensorMetricVariables } from '@dataconnect/generated';

// The `UpdateSensorMetric` mutation requires an argument of type `UpdateSensorMetricVariables`:
const updateSensorMetricVars: UpdateSensorMetricVariables = {
  id: ..., 
  value: ..., 
};

// Call the `updateSensorMetricRef()` function to get a reference to the mutation.
const ref = updateSensorMetricRef(updateSensorMetricVars);
// Variables can be defined inline as well.
const ref = updateSensorMetricRef({ id: ..., value: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateSensorMetricRef(dataConnect, updateSensorMetricVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.sensorMetric_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric_update);
});
```

## DeleteSensorMetric
You can execute the `DeleteSensorMetric` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteSensorMetric(vars: DeleteSensorMetricVariables): MutationPromise<DeleteSensorMetricData, DeleteSensorMetricVariables>;

interface DeleteSensorMetricRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteSensorMetricVariables): MutationRef<DeleteSensorMetricData, DeleteSensorMetricVariables>;
}
export const deleteSensorMetricRef: DeleteSensorMetricRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteSensorMetric(dc: DataConnect, vars: DeleteSensorMetricVariables): MutationPromise<DeleteSensorMetricData, DeleteSensorMetricVariables>;

interface DeleteSensorMetricRef {
  ...
  (dc: DataConnect, vars: DeleteSensorMetricVariables): MutationRef<DeleteSensorMetricData, DeleteSensorMetricVariables>;
}
export const deleteSensorMetricRef: DeleteSensorMetricRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteSensorMetricRef:
```typescript
const name = deleteSensorMetricRef.operationName;
console.log(name);
```

### Variables
The `DeleteSensorMetric` mutation requires an argument of type `DeleteSensorMetricVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteSensorMetricVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteSensorMetric` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteSensorMetricData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteSensorMetricData {
  sensorMetric_delete?: SensorMetric_Key | null;
}
```
### Using `DeleteSensorMetric`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteSensorMetric, DeleteSensorMetricVariables } from '@dataconnect/generated';

// The `DeleteSensorMetric` mutation requires an argument of type `DeleteSensorMetricVariables`:
const deleteSensorMetricVars: DeleteSensorMetricVariables = {
  id: ..., 
};

// Call the `deleteSensorMetric()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteSensorMetric(deleteSensorMetricVars);
// Variables can be defined inline as well.
const { data } = await deleteSensorMetric({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteSensorMetric(dataConnect, deleteSensorMetricVars);

console.log(data.sensorMetric_delete);

// Or, you can use the `Promise` API.
deleteSensorMetric(deleteSensorMetricVars).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric_delete);
});
```

### Using `DeleteSensorMetric`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteSensorMetricRef, DeleteSensorMetricVariables } from '@dataconnect/generated';

// The `DeleteSensorMetric` mutation requires an argument of type `DeleteSensorMetricVariables`:
const deleteSensorMetricVars: DeleteSensorMetricVariables = {
  id: ..., 
};

// Call the `deleteSensorMetricRef()` function to get a reference to the mutation.
const ref = deleteSensorMetricRef(deleteSensorMetricVars);
// Variables can be defined inline as well.
const ref = deleteSensorMetricRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteSensorMetricRef(dataConnect, deleteSensorMetricVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.sensorMetric_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.sensorMetric_delete);
});
```

## CreateZone
You can execute the `CreateZone` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createZone(vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;

interface CreateZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
}
export const createZoneRef: CreateZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createZone(dc: DataConnect, vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;

interface CreateZoneRef {
  ...
  (dc: DataConnect, vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
}
export const createZoneRef: CreateZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createZoneRef:
```typescript
const name = createZoneRef.operationName;
console.log(name);
```

### Variables
The `CreateZone` mutation requires an argument of type `CreateZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateZoneVariables {
  zoneName: string;
  coolingType: string;
}
```
### Return Type
Recall that executing the `CreateZone` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateZoneData {
  zone_insert: Zone_Key;
}
```
### Using `CreateZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createZone, CreateZoneVariables } from '@dataconnect/generated';

// The `CreateZone` mutation requires an argument of type `CreateZoneVariables`:
const createZoneVars: CreateZoneVariables = {
  zoneName: ..., 
  coolingType: ..., 
};

// Call the `createZone()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createZone(createZoneVars);
// Variables can be defined inline as well.
const { data } = await createZone({ zoneName: ..., coolingType: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createZone(dataConnect, createZoneVars);

console.log(data.zone_insert);

// Or, you can use the `Promise` API.
createZone(createZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone_insert);
});
```

### Using `CreateZone`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createZoneRef, CreateZoneVariables } from '@dataconnect/generated';

// The `CreateZone` mutation requires an argument of type `CreateZoneVariables`:
const createZoneVars: CreateZoneVariables = {
  zoneName: ..., 
  coolingType: ..., 
};

// Call the `createZoneRef()` function to get a reference to the mutation.
const ref = createZoneRef(createZoneVars);
// Variables can be defined inline as well.
const ref = createZoneRef({ zoneName: ..., coolingType: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createZoneRef(dataConnect, createZoneVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.zone_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.zone_insert);
});
```

## UpdateZone
You can execute the `UpdateZone` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateZone(vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;

interface UpdateZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
}
export const updateZoneRef: UpdateZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateZone(dc: DataConnect, vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;

interface UpdateZoneRef {
  ...
  (dc: DataConnect, vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
}
export const updateZoneRef: UpdateZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateZoneRef:
```typescript
const name = updateZoneRef.operationName;
console.log(name);
```

### Variables
The `UpdateZone` mutation requires an argument of type `UpdateZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateZoneVariables {
  id: UUIDString;
  coolingType: string;
}
```
### Return Type
Recall that executing the `UpdateZone` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateZoneData {
  zone_update?: Zone_Key | null;
}
```
### Using `UpdateZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateZone, UpdateZoneVariables } from '@dataconnect/generated';

// The `UpdateZone` mutation requires an argument of type `UpdateZoneVariables`:
const updateZoneVars: UpdateZoneVariables = {
  id: ..., 
  coolingType: ..., 
};

// Call the `updateZone()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateZone(updateZoneVars);
// Variables can be defined inline as well.
const { data } = await updateZone({ id: ..., coolingType: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateZone(dataConnect, updateZoneVars);

console.log(data.zone_update);

// Or, you can use the `Promise` API.
updateZone(updateZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone_update);
});
```

### Using `UpdateZone`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateZoneRef, UpdateZoneVariables } from '@dataconnect/generated';

// The `UpdateZone` mutation requires an argument of type `UpdateZoneVariables`:
const updateZoneVars: UpdateZoneVariables = {
  id: ..., 
  coolingType: ..., 
};

// Call the `updateZoneRef()` function to get a reference to the mutation.
const ref = updateZoneRef(updateZoneVars);
// Variables can be defined inline as well.
const ref = updateZoneRef({ id: ..., coolingType: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateZoneRef(dataConnect, updateZoneVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.zone_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.zone_update);
});
```

## DeleteZone
You can execute the `DeleteZone` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteZone(vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;

interface DeleteZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
}
export const deleteZoneRef: DeleteZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteZone(dc: DataConnect, vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;

interface DeleteZoneRef {
  ...
  (dc: DataConnect, vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
}
export const deleteZoneRef: DeleteZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteZoneRef:
```typescript
const name = deleteZoneRef.operationName;
console.log(name);
```

### Variables
The `DeleteZone` mutation requires an argument of type `DeleteZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteZoneVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteZone` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteZoneData {
  zone_delete?: Zone_Key | null;
}
```
### Using `DeleteZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteZone, DeleteZoneVariables } from '@dataconnect/generated';

// The `DeleteZone` mutation requires an argument of type `DeleteZoneVariables`:
const deleteZoneVars: DeleteZoneVariables = {
  id: ..., 
};

// Call the `deleteZone()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteZone(deleteZoneVars);
// Variables can be defined inline as well.
const { data } = await deleteZone({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteZone(dataConnect, deleteZoneVars);

console.log(data.zone_delete);

// Or, you can use the `Promise` API.
deleteZone(deleteZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone_delete);
});
```

### Using `DeleteZone`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteZoneRef, DeleteZoneVariables } from '@dataconnect/generated';

// The `DeleteZone` mutation requires an argument of type `DeleteZoneVariables`:
const deleteZoneVars: DeleteZoneVariables = {
  id: ..., 
};

// Call the `deleteZoneRef()` function to get a reference to the mutation.
const ref = deleteZoneRef(deleteZoneVars);
// Variables can be defined inline as well.
const ref = deleteZoneRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteZoneRef(dataConnect, deleteZoneVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.zone_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.zone_delete);
});
```

## CreatePresentation
You can execute the `CreatePresentation` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createPresentation(vars: CreatePresentationVariables): MutationPromise<CreatePresentationData, CreatePresentationVariables>;

interface CreatePresentationRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreatePresentationVariables): MutationRef<CreatePresentationData, CreatePresentationVariables>;
}
export const createPresentationRef: CreatePresentationRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createPresentation(dc: DataConnect, vars: CreatePresentationVariables): MutationPromise<CreatePresentationData, CreatePresentationVariables>;

interface CreatePresentationRef {
  ...
  (dc: DataConnect, vars: CreatePresentationVariables): MutationRef<CreatePresentationData, CreatePresentationVariables>;
}
export const createPresentationRef: CreatePresentationRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createPresentationRef:
```typescript
const name = createPresentationRef.operationName;
console.log(name);
```

### Variables
The `CreatePresentation` mutation requires an argument of type `CreatePresentationVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreatePresentationVariables {
  title: string;
}
```
### Return Type
Recall that executing the `CreatePresentation` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreatePresentationData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreatePresentationData {
  presentation_insert: Presentation_Key;
}
```
### Using `CreatePresentation`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createPresentation, CreatePresentationVariables } from '@dataconnect/generated';

// The `CreatePresentation` mutation requires an argument of type `CreatePresentationVariables`:
const createPresentationVars: CreatePresentationVariables = {
  title: ..., 
};

// Call the `createPresentation()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createPresentation(createPresentationVars);
// Variables can be defined inline as well.
const { data } = await createPresentation({ title: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createPresentation(dataConnect, createPresentationVars);

console.log(data.presentation_insert);

// Or, you can use the `Promise` API.
createPresentation(createPresentationVars).then((response) => {
  const data = response.data;
  console.log(data.presentation_insert);
});
```

### Using `CreatePresentation`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createPresentationRef, CreatePresentationVariables } from '@dataconnect/generated';

// The `CreatePresentation` mutation requires an argument of type `CreatePresentationVariables`:
const createPresentationVars: CreatePresentationVariables = {
  title: ..., 
};

// Call the `createPresentationRef()` function to get a reference to the mutation.
const ref = createPresentationRef(createPresentationVars);
// Variables can be defined inline as well.
const ref = createPresentationRef({ title: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createPresentationRef(dataConnect, createPresentationVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.presentation_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.presentation_insert);
});
```

## UpdatePresentation
You can execute the `UpdatePresentation` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updatePresentation(vars: UpdatePresentationVariables): MutationPromise<UpdatePresentationData, UpdatePresentationVariables>;

interface UpdatePresentationRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdatePresentationVariables): MutationRef<UpdatePresentationData, UpdatePresentationVariables>;
}
export const updatePresentationRef: UpdatePresentationRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updatePresentation(dc: DataConnect, vars: UpdatePresentationVariables): MutationPromise<UpdatePresentationData, UpdatePresentationVariables>;

interface UpdatePresentationRef {
  ...
  (dc: DataConnect, vars: UpdatePresentationVariables): MutationRef<UpdatePresentationData, UpdatePresentationVariables>;
}
export const updatePresentationRef: UpdatePresentationRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updatePresentationRef:
```typescript
const name = updatePresentationRef.operationName;
console.log(name);
```

### Variables
The `UpdatePresentation` mutation requires an argument of type `UpdatePresentationVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdatePresentationVariables {
  id: UUIDString;
  slideOrder: number;
}
```
### Return Type
Recall that executing the `UpdatePresentation` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdatePresentationData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdatePresentationData {
  presentation_update?: Presentation_Key | null;
}
```
### Using `UpdatePresentation`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updatePresentation, UpdatePresentationVariables } from '@dataconnect/generated';

// The `UpdatePresentation` mutation requires an argument of type `UpdatePresentationVariables`:
const updatePresentationVars: UpdatePresentationVariables = {
  id: ..., 
  slideOrder: ..., 
};

// Call the `updatePresentation()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updatePresentation(updatePresentationVars);
// Variables can be defined inline as well.
const { data } = await updatePresentation({ id: ..., slideOrder: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updatePresentation(dataConnect, updatePresentationVars);

console.log(data.presentation_update);

// Or, you can use the `Promise` API.
updatePresentation(updatePresentationVars).then((response) => {
  const data = response.data;
  console.log(data.presentation_update);
});
```

### Using `UpdatePresentation`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updatePresentationRef, UpdatePresentationVariables } from '@dataconnect/generated';

// The `UpdatePresentation` mutation requires an argument of type `UpdatePresentationVariables`:
const updatePresentationVars: UpdatePresentationVariables = {
  id: ..., 
  slideOrder: ..., 
};

// Call the `updatePresentationRef()` function to get a reference to the mutation.
const ref = updatePresentationRef(updatePresentationVars);
// Variables can be defined inline as well.
const ref = updatePresentationRef({ id: ..., slideOrder: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updatePresentationRef(dataConnect, updatePresentationVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.presentation_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.presentation_update);
});
```

## DeletePresentation
You can execute the `DeletePresentation` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deletePresentation(vars: DeletePresentationVariables): MutationPromise<DeletePresentationData, DeletePresentationVariables>;

interface DeletePresentationRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeletePresentationVariables): MutationRef<DeletePresentationData, DeletePresentationVariables>;
}
export const deletePresentationRef: DeletePresentationRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deletePresentation(dc: DataConnect, vars: DeletePresentationVariables): MutationPromise<DeletePresentationData, DeletePresentationVariables>;

interface DeletePresentationRef {
  ...
  (dc: DataConnect, vars: DeletePresentationVariables): MutationRef<DeletePresentationData, DeletePresentationVariables>;
}
export const deletePresentationRef: DeletePresentationRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deletePresentationRef:
```typescript
const name = deletePresentationRef.operationName;
console.log(name);
```

### Variables
The `DeletePresentation` mutation requires an argument of type `DeletePresentationVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeletePresentationVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeletePresentation` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeletePresentationData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeletePresentationData {
  presentation_delete?: Presentation_Key | null;
}
```
### Using `DeletePresentation`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deletePresentation, DeletePresentationVariables } from '@dataconnect/generated';

// The `DeletePresentation` mutation requires an argument of type `DeletePresentationVariables`:
const deletePresentationVars: DeletePresentationVariables = {
  id: ..., 
};

// Call the `deletePresentation()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deletePresentation(deletePresentationVars);
// Variables can be defined inline as well.
const { data } = await deletePresentation({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deletePresentation(dataConnect, deletePresentationVars);

console.log(data.presentation_delete);

// Or, you can use the `Promise` API.
deletePresentation(deletePresentationVars).then((response) => {
  const data = response.data;
  console.log(data.presentation_delete);
});
```

### Using `DeletePresentation`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deletePresentationRef, DeletePresentationVariables } from '@dataconnect/generated';

// The `DeletePresentation` mutation requires an argument of type `DeletePresentationVariables`:
const deletePresentationVars: DeletePresentationVariables = {
  id: ..., 
};

// Call the `deletePresentationRef()` function to get a reference to the mutation.
const ref = deletePresentationRef(deletePresentationVars);
// Variables can be defined inline as well.
const ref = deletePresentationRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deletePresentationRef(dataConnect, deletePresentationVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.presentation_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.presentation_delete);
});
```

## CreateReportWidget
You can execute the `CreateReportWidget` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createReportWidget(vars: CreateReportWidgetVariables): MutationPromise<CreateReportWidgetData, CreateReportWidgetVariables>;

interface CreateReportWidgetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateReportWidgetVariables): MutationRef<CreateReportWidgetData, CreateReportWidgetVariables>;
}
export const createReportWidgetRef: CreateReportWidgetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createReportWidget(dc: DataConnect, vars: CreateReportWidgetVariables): MutationPromise<CreateReportWidgetData, CreateReportWidgetVariables>;

interface CreateReportWidgetRef {
  ...
  (dc: DataConnect, vars: CreateReportWidgetVariables): MutationRef<CreateReportWidgetData, CreateReportWidgetVariables>;
}
export const createReportWidgetRef: CreateReportWidgetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createReportWidgetRef:
```typescript
const name = createReportWidgetRef.operationName;
console.log(name);
```

### Variables
The `CreateReportWidget` mutation requires an argument of type `CreateReportWidgetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateReportWidgetVariables {
  widgetType: string;
  dataQueryParameters: string;
  presentationId: UUIDString;
}
```
### Return Type
Recall that executing the `CreateReportWidget` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateReportWidgetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateReportWidgetData {
  reportWidget_insert: ReportWidget_Key;
}
```
### Using `CreateReportWidget`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createReportWidget, CreateReportWidgetVariables } from '@dataconnect/generated';

// The `CreateReportWidget` mutation requires an argument of type `CreateReportWidgetVariables`:
const createReportWidgetVars: CreateReportWidgetVariables = {
  widgetType: ..., 
  dataQueryParameters: ..., 
  presentationId: ..., 
};

// Call the `createReportWidget()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createReportWidget(createReportWidgetVars);
// Variables can be defined inline as well.
const { data } = await createReportWidget({ widgetType: ..., dataQueryParameters: ..., presentationId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createReportWidget(dataConnect, createReportWidgetVars);

console.log(data.reportWidget_insert);

// Or, you can use the `Promise` API.
createReportWidget(createReportWidgetVars).then((response) => {
  const data = response.data;
  console.log(data.reportWidget_insert);
});
```

### Using `CreateReportWidget`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createReportWidgetRef, CreateReportWidgetVariables } from '@dataconnect/generated';

// The `CreateReportWidget` mutation requires an argument of type `CreateReportWidgetVariables`:
const createReportWidgetVars: CreateReportWidgetVariables = {
  widgetType: ..., 
  dataQueryParameters: ..., 
  presentationId: ..., 
};

// Call the `createReportWidgetRef()` function to get a reference to the mutation.
const ref = createReportWidgetRef(createReportWidgetVars);
// Variables can be defined inline as well.
const ref = createReportWidgetRef({ widgetType: ..., dataQueryParameters: ..., presentationId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createReportWidgetRef(dataConnect, createReportWidgetVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.reportWidget_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.reportWidget_insert);
});
```

## UpdateReportWidget
You can execute the `UpdateReportWidget` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateReportWidget(vars: UpdateReportWidgetVariables): MutationPromise<UpdateReportWidgetData, UpdateReportWidgetVariables>;

interface UpdateReportWidgetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateReportWidgetVariables): MutationRef<UpdateReportWidgetData, UpdateReportWidgetVariables>;
}
export const updateReportWidgetRef: UpdateReportWidgetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateReportWidget(dc: DataConnect, vars: UpdateReportWidgetVariables): MutationPromise<UpdateReportWidgetData, UpdateReportWidgetVariables>;

interface UpdateReportWidgetRef {
  ...
  (dc: DataConnect, vars: UpdateReportWidgetVariables): MutationRef<UpdateReportWidgetData, UpdateReportWidgetVariables>;
}
export const updateReportWidgetRef: UpdateReportWidgetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateReportWidgetRef:
```typescript
const name = updateReportWidgetRef.operationName;
console.log(name);
```

### Variables
The `UpdateReportWidget` mutation requires an argument of type `UpdateReportWidgetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateReportWidgetVariables {
  id: UUIDString;
  widgetType: string;
}
```
### Return Type
Recall that executing the `UpdateReportWidget` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateReportWidgetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateReportWidgetData {
  reportWidget_update?: ReportWidget_Key | null;
}
```
### Using `UpdateReportWidget`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateReportWidget, UpdateReportWidgetVariables } from '@dataconnect/generated';

// The `UpdateReportWidget` mutation requires an argument of type `UpdateReportWidgetVariables`:
const updateReportWidgetVars: UpdateReportWidgetVariables = {
  id: ..., 
  widgetType: ..., 
};

// Call the `updateReportWidget()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateReportWidget(updateReportWidgetVars);
// Variables can be defined inline as well.
const { data } = await updateReportWidget({ id: ..., widgetType: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateReportWidget(dataConnect, updateReportWidgetVars);

console.log(data.reportWidget_update);

// Or, you can use the `Promise` API.
updateReportWidget(updateReportWidgetVars).then((response) => {
  const data = response.data;
  console.log(data.reportWidget_update);
});
```

### Using `UpdateReportWidget`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateReportWidgetRef, UpdateReportWidgetVariables } from '@dataconnect/generated';

// The `UpdateReportWidget` mutation requires an argument of type `UpdateReportWidgetVariables`:
const updateReportWidgetVars: UpdateReportWidgetVariables = {
  id: ..., 
  widgetType: ..., 
};

// Call the `updateReportWidgetRef()` function to get a reference to the mutation.
const ref = updateReportWidgetRef(updateReportWidgetVars);
// Variables can be defined inline as well.
const ref = updateReportWidgetRef({ id: ..., widgetType: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateReportWidgetRef(dataConnect, updateReportWidgetVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.reportWidget_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.reportWidget_update);
});
```

## DeleteReportWidget
You can execute the `DeleteReportWidget` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteReportWidget(vars: DeleteReportWidgetVariables): MutationPromise<DeleteReportWidgetData, DeleteReportWidgetVariables>;

interface DeleteReportWidgetRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteReportWidgetVariables): MutationRef<DeleteReportWidgetData, DeleteReportWidgetVariables>;
}
export const deleteReportWidgetRef: DeleteReportWidgetRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteReportWidget(dc: DataConnect, vars: DeleteReportWidgetVariables): MutationPromise<DeleteReportWidgetData, DeleteReportWidgetVariables>;

interface DeleteReportWidgetRef {
  ...
  (dc: DataConnect, vars: DeleteReportWidgetVariables): MutationRef<DeleteReportWidgetData, DeleteReportWidgetVariables>;
}
export const deleteReportWidgetRef: DeleteReportWidgetRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteReportWidgetRef:
```typescript
const name = deleteReportWidgetRef.operationName;
console.log(name);
```

### Variables
The `DeleteReportWidget` mutation requires an argument of type `DeleteReportWidgetVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteReportWidgetVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteReportWidget` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteReportWidgetData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteReportWidgetData {
  reportWidget_delete?: ReportWidget_Key | null;
}
```
### Using `DeleteReportWidget`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteReportWidget, DeleteReportWidgetVariables } from '@dataconnect/generated';

// The `DeleteReportWidget` mutation requires an argument of type `DeleteReportWidgetVariables`:
const deleteReportWidgetVars: DeleteReportWidgetVariables = {
  id: ..., 
};

// Call the `deleteReportWidget()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteReportWidget(deleteReportWidgetVars);
// Variables can be defined inline as well.
const { data } = await deleteReportWidget({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteReportWidget(dataConnect, deleteReportWidgetVars);

console.log(data.reportWidget_delete);

// Or, you can use the `Promise` API.
deleteReportWidget(deleteReportWidgetVars).then((response) => {
  const data = response.data;
  console.log(data.reportWidget_delete);
});
```

### Using `DeleteReportWidget`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteReportWidgetRef, DeleteReportWidgetVariables } from '@dataconnect/generated';

// The `DeleteReportWidget` mutation requires an argument of type `DeleteReportWidgetVariables`:
const deleteReportWidgetVars: DeleteReportWidgetVariables = {
  id: ..., 
};

// Call the `deleteReportWidgetRef()` function to get a reference to the mutation.
const ref = deleteReportWidgetRef(deleteReportWidgetVars);
// Variables can be defined inline as well.
const ref = deleteReportWidgetRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteReportWidgetRef(dataConnect, deleteReportWidgetVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.reportWidget_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.reportWidget_delete);
});
```

