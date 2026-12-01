import 'server-only'
import type { ProfileChanges, NewInvite, UserProfile } from '@/domain/access/profile'
import { DomainError } from '@/domain/shared/errors'
import { asAuthUserId, asBusinessUnitId, asUserProfileId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { userProfileModel, type UserProfileDoc } from '@/server/db/models/user-profile'
import type { DbSession } from '@/server/db/transaction'
import { isDuplicateKeyError, toObjectId } from './errors'

type Opts = { session?: DbSession }

function toDomain(doc: UserProfileDoc): UserProfile {
  return {
    id: asUserProfileId(doc._id.toHexString()),
    email: doc.email,
    authUserId: doc.authUserId ? asAuthUserId(doc.authUserId) : null,
    name: doc.name ?? null,
    role: doc.role,
    buIds: doc.buIds.map((id) => asBusinessUnitId(id.toHexString())),
    status: doc.status,
    invitedBy: doc.invitedBy ? asUserProfileId(doc.invitedBy.toHexString()) : null,
    invitedAt: doc.invitedAt,
    activatedAt: doc.activatedAt ?? null,
    archivedAt: doc.archivedAt ?? null,
    version: doc.version,
  }
}

async function model() {
  return userProfileModel(await getConnection())
}

export const userProfilesRepo = {
  async findById(id: string, opts: Opts = {}): Promise<UserProfile | null> {
    const M = await model()
    const doc = await M.findById(toObjectId(id))
      .session(opts.session ?? null)
      .lean<UserProfileDoc>()
    return doc ? toDomain(doc) : null
  },

  async findByEmail(email: string, opts: Opts = {}): Promise<UserProfile | null> {
    const M = await model()
    const doc = await M.findOne({ email: email.toLowerCase() })
      .session(opts.session ?? null)
      .lean<UserProfileDoc>()
    return doc ? toDomain(doc) : null
  },

  async findByAuthUserId(authUserId: string, opts: Opts = {}): Promise<UserProfile | null> {
    const M = await model()
    const doc = await M.findOne({ authUserId })
      .session(opts.session ?? null)
      .lean<UserProfileDoc>()
    return doc ? toDomain(doc) : null
  },

  async list(opts: Opts = {}): Promise<UserProfile[]> {
    const M = await model()
    const docs = await M.find({})
      .sort({ status: 1, email: 1 })
      .session(opts.session ?? null)
      .lean<UserProfileDoc[]>()
    return docs.map(toDomain)
  },

  async countActiveGeneralDirectors(opts: Opts = {}): Promise<number> {
    const M = await model()
    return M.countDocuments({ role: 'general_director', status: 'active' }).session(
      opts.session ?? null,
    )
  },

  async insert(invite: NewInvite, opts: Opts = {}): Promise<UserProfile> {
    const M = await model()
    try {
      const [doc] = await M.create(
        [
          {
            ...invite,
            buIds: invite.buIds.map(toObjectId),
            invitedBy: invite.invitedBy ? toObjectId(invite.invitedBy) : null,
          },
        ],
        { session: opts.session },
      )
      if (!doc) throw new Error('insert returned no document')
      return toDomain(doc.toObject() as UserProfileDoc)
    } catch (error) {
      if (isDuplicateKeyError(error))
        throw new DomainError('already_invited', 'email already has a profile')
      throw error
    }
  },

  /**
   * Aplica as mudanças se `version` ainda for a esperada (controle otimista).
   * Versão desatualizada → `conflict` (API_SPECIFICATION).
   */
  async update(
    id: string,
    expectedVersion: number,
    changes: ProfileChanges,
    opts: Opts = {},
  ): Promise<UserProfile> {
    const M = await model()
    const $set: Record<string, unknown> = { ...changes }
    if (changes.buIds) $set.buIds = changes.buIds.map(toObjectId)
    const doc = await M.findOneAndUpdate(
      { _id: toObjectId(id), version: expectedVersion },
      { $set, $inc: { version: 1 } },
      { returnDocument: 'after', session: opts.session, runValidators: true },
    ).lean<UserProfileDoc>()
    if (!doc) {
      const exists = await M.exists({ _id: toObjectId(id) }).session(opts.session ?? null)
      throw new DomainError(exists ? 'conflict' : 'not_found', 'profile update did not match')
    }
    return toDomain(doc)
  },
}
