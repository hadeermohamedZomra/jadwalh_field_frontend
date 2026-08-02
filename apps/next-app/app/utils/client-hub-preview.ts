/** Query flag for staff “Preview as Client” chrome-less Client Hub views. */
export const CLIENT_HUB_PREVIEW_PARAM = 'preview'
export const CLIENT_HUB_PREVIEW_VALUE = '1'

export function isClientHubPreview(
  searchParams: Pick<URLSearchParams, 'get'>,
): boolean {
  return searchParams.get(CLIENT_HUB_PREVIEW_PARAM) === CLIENT_HUB_PREVIEW_VALUE
}

export function clientHubPreviewQueryString(): string {
  return `${CLIENT_HUB_PREVIEW_PARAM}=${CLIENT_HUB_PREVIEW_VALUE}`
}
