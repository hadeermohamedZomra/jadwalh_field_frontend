export function buildRequestChangesFormData(requestDetails: string): FormData {
  const formData = new FormData()
  formData.append('request_details', requestDetails.trim())
  return formData
}
