const AccessLog = require('../models/AccessLog');

async function recordAccess({ studentId, counsellor, dataType, recordCount = 0 }) {
  if (!studentId || !counsellor) return null;
  return AccessLog.create({
    studentId,
    counsellorId: counsellor._id,
    counsellorName: counsellor.name,
    dataType,
    recordCount,
    accessedAt: new Date()
  });
}

module.exports = { recordAccess };
