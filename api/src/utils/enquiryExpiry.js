const Enquiry = require("../models/Enquiry");
const { parseYmd, getTodayIndiaYmd } = require("./dateUtils");

async function expireStaleEnquiries(now = new Date()) {
  const today = parseYmd(getTodayIndiaYmd(now));
  const inactiveBefore = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  return Enquiry.updateMany(
    {
      status: { $in: ["new", "contacted"] },
      $or: [
        { eventDate: { $lt: today } },
        { lastMessageAt: { $lt: inactiveBefore } },
        {
          lastMessageAt: { $exists: false },
          createdAt: { $lt: inactiveBefore }
        }
      ]
    },
    { $set: { status: "expired" } }
  );
}

module.exports = expireStaleEnquiries;
