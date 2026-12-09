export function makeR2Storage(AwsClient, env) {
  const ready = Boolean(env.endpoint && env.accessKeyId && env.secretAccessKey && env.bucket)
  const aws = ready ? new AwsClient({ accessKeyId: env.accessKeyId, secretAccessKey: env.secretAccessKey, service: 's3', region: 'auto', retries: 2 }) : null
  const objectUrl = key => `${env.endpoint.replace(/\/$/, '')}/${encodeURIComponent(env.bucket)}/${key.split('/').map(encodeURIComponent).join('/')}`
  return {
    ready,
    async put(key, bytes, type) {
      const response = await aws.fetch(objectUrl(key), { method: 'PUT', body: bytes, headers: { 'Content-Type': type, 'Cache-Control': 'private, no-store' } })
      if (!response.ok) throw new Error('R2 upload failed')
    },
    async remove(key) {
      const response = await aws.fetch(objectUrl(key), { method: 'DELETE' })
      if (!response.ok && response.status !== 404) throw new Error('R2 removal failed')
    },
    async readUrl(key, type, name) {
      const url = new URL(objectUrl(key))
      url.searchParams.set('X-Amz-Expires', '300')
      url.searchParams.set('response-content-type', type)
      // Unicode filenames are supported without allowing header injection.
      url.searchParams.set('response-content-disposition', `inline; filename="document"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())}`)
      return (await aws.sign(url.toString(), { method: 'GET', aws: { signQuery: true } })).url
    },
  }
}
