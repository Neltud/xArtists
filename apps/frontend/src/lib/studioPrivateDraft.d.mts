export const STUDIO_PRIVATE_DRAFT_MAX_BYTES: number
type StudioDraftText={title:string;description:string;rights:string}
export function exportStudioPrivateDraft(file:File,meta:StudioDraftText):Promise<Blob>
export function importStudioPrivateDraft(blob:Blob):Promise<StudioDraftText&{file:File}>
