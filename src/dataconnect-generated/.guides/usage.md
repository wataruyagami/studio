# Basic Usage

Always prioritize using a supported framework over using the generated SDK
directly. Supported frameworks simplify the developer experience and help ensure
best practices are followed.




### React
For each operation, there is a wrapper hook that can be used to call the operation.

Here are all of the hooks that get generated:
```ts
import { useCreateHardwareAsset, useUpdateHardwareAsset, useDeleteHardwareAsset, useGetHardwareAsset, useListHardwareAssets, useCreateRack, useUpdateRack, useDeleteRack, useGetRack, useListRacks } from '@dataconnect/generated/react';
// The types of these hooks are available in react/index.d.ts

const { data, isPending, isSuccess, isError, error } = useCreateHardwareAsset(createHardwareAssetVars);

const { data, isPending, isSuccess, isError, error } = useUpdateHardwareAsset(updateHardwareAssetVars);

const { data, isPending, isSuccess, isError, error } = useDeleteHardwareAsset(deleteHardwareAssetVars);

const { data, isPending, isSuccess, isError, error } = useGetHardwareAsset(getHardwareAssetVars);

const { data, isPending, isSuccess, isError, error } = useListHardwareAssets();

const { data, isPending, isSuccess, isError, error } = useCreateRack(createRackVars);

const { data, isPending, isSuccess, isError, error } = useUpdateRack(updateRackVars);

const { data, isPending, isSuccess, isError, error } = useDeleteRack(deleteRackVars);

const { data, isPending, isSuccess, isError, error } = useGetRack(getRackVars);

const { data, isPending, isSuccess, isError, error } = useListRacks();

```

Here's an example from a different generated SDK:

```ts
import { useListAllMovies } from '@dataconnect/generated/react';

function MyComponent() {
  const { isLoading, data, error } = useListAllMovies();
  if(isLoading) {
    return <div>Loading...</div>
  }
  if(error) {
    return <div> An Error Occurred: {error} </div>
  }
}

// App.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MyComponent from './my-component';

function App() {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
    <MyComponent />
  </QueryClientProvider>
}
```



## Advanced Usage
If a user is not using a supported framework, they can use the generated SDK directly.

Here's an example of how to use it with the first 5 operations:

```js
import { createHardwareAsset, updateHardwareAsset, deleteHardwareAsset, getHardwareAsset, listHardwareAssets, createRack, updateRack, deleteRack, getRack, listRacks } from '@dataconnect/generated';


// Operation CreateHardwareAsset:  For variables, look at type CreateHardwareAssetVars in ../index.d.ts
const { data } = await CreateHardwareAsset(dataConnect, createHardwareAssetVars);

// Operation UpdateHardwareAsset:  For variables, look at type UpdateHardwareAssetVars in ../index.d.ts
const { data } = await UpdateHardwareAsset(dataConnect, updateHardwareAssetVars);

// Operation DeleteHardwareAsset:  For variables, look at type DeleteHardwareAssetVars in ../index.d.ts
const { data } = await DeleteHardwareAsset(dataConnect, deleteHardwareAssetVars);

// Operation GetHardwareAsset:  For variables, look at type GetHardwareAssetVars in ../index.d.ts
const { data } = await GetHardwareAsset(dataConnect, getHardwareAssetVars);

// Operation ListHardwareAssets: 
const { data } = await ListHardwareAssets(dataConnect);

// Operation CreateRack:  For variables, look at type CreateRackVars in ../index.d.ts
const { data } = await CreateRack(dataConnect, createRackVars);

// Operation UpdateRack:  For variables, look at type UpdateRackVars in ../index.d.ts
const { data } = await UpdateRack(dataConnect, updateRackVars);

// Operation DeleteRack:  For variables, look at type DeleteRackVars in ../index.d.ts
const { data } = await DeleteRack(dataConnect, deleteRackVars);

// Operation GetRack:  For variables, look at type GetRackVars in ../index.d.ts
const { data } = await GetRack(dataConnect, getRackVars);

// Operation ListRacks: 
const { data } = await ListRacks(dataConnect);


```