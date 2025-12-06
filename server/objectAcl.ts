export type AclPolicy = "public" | "private";

export interface ObjectAcl {
  objectPath: string;
  ownerId: string;
  policy: AclPolicy;
}

const objectAclMap = new Map<string, ObjectAcl>();

export function setObjectAcl(objectPath: string, ownerId: string, policy: AclPolicy = "public"): void {
  objectAclMap.set(objectPath, { objectPath, ownerId, policy });
}

export function getObjectAcl(objectPath: string): ObjectAcl | undefined {
  return objectAclMap.get(objectPath);
}

export function canAccessObject(objectPath: string, userId: string | null): boolean {
  const acl = objectAclMap.get(objectPath);
  
  if (!acl) {
    return false;
  }
  
  if (acl.policy === "public") {
    return true;
  }
  
  return userId === acl.ownerId;
}

export function deleteObjectAcl(objectPath: string): void {
  objectAclMap.delete(objectPath);
}
