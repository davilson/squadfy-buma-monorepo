import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'
import { PROFILE_STATUSES } from '@/domain/access/profile'
import { ROLES } from '@/domain/access/roles'
import { basePlugin, noDeletePlugin } from '../plugins/base'

const schema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    authUserId: { type: String, default: null },
    name: { type: String, default: null },
    role: { type: String, enum: ROLES, required: true },
    buIds: { type: [Schema.Types.ObjectId], default: [] },
    status: { type: String, enum: PROFILE_STATUSES, required: true },
    invitedBy: { type: Schema.Types.ObjectId, default: null },
    invitedAt: { type: Date, required: true },
    activatedAt: { type: Date, default: null },
  },
  { collection: 'user_profiles' },
)
schema.plugin(basePlugin)
schema.plugin(noDeletePlugin, { collection: 'user_profiles' })

schema.index({ email: 1 }, { unique: true })
schema.index(
  { authUserId: 1 },
  { unique: true, partialFilterExpression: { authUserId: { $type: 'string' } } },
)
schema.index({ status: 1 })
schema.index({ role: 1, status: 1 })

export type UserProfileDoc = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId
  version: number
  archivedAt: Date | null
}

export function userProfileModel(conn: Connection): Model<UserProfileDoc> {
  return (
    (conn.models.UserProfile as Model<UserProfileDoc> | undefined) ??
    conn.model<UserProfileDoc>('UserProfile', schema)
  )
}
