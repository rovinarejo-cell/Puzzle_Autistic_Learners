import { createResponseHistory } from './responseHistory'
import { workspaceStorage } from './workspace'

export const browserHistory = createResponseHistory(workspaceStorage)
