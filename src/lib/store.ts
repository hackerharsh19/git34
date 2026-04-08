// Simple in-memory storage for organizational data
// Note: In a production serverless environment, this would reset on cold starts.
// For this prototype, it serves as the temporary database.

declare global {
  var orgData: any[] | null;
}

export function getOrgData(): any[] {
  if (!global.orgData) {
    global.orgData = [];
  }
  return global.orgData;
}

export function setOrgData(data: any[]) {
  global.orgData = data;
}

export function clearOrgData() {
  global.orgData = [];
}
