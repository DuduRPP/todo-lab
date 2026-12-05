# Project architecture

The React client owns task interactions in [App.tsx](../client/src/App.tsx). The local storage boundary lives in [taskStorage.ts](../client/src/taskStorage.ts). Task identity is separate from the title. Creation, completion, and deletion update the visible list after a successful write. Older records without completion status load as open.
