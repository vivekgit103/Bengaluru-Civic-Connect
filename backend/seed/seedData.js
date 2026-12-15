require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const {
  ROLES,
  CATEGORY_TO_DEPARTMENT,
  CATEGORY_SLA_HOURS,
  NOTIFICATION_TYPES,
} = require('../config/constants');

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

const SAMPLE_COMPLAINTS = [
  {
    title: 'Deep pothole near Sony World Junction',
    description: 'Large crater on 80 Feet Road causing two-wheelers to swerve dangerously during evening traffic.',
    category: 'Pothole',
    area: 'Koramangala',
    address: '80 Feet Road, near Sony World Signal, Koramangala 4th Block',
    lat: 12.9352,
    lng: 77.6245,
    status: 'In Progress',
    daysBack: 2,
    supports: 6,
  },
  {
    title: 'Uncollected garbage pile at 100 Feet Road corner',
    description: 'Overflowing waste bags dumped beside the footpath for three days, creating foul smell and stray dog menace.',
    category: 'Garbage',
    area: 'Indiranagar',
    address: '100 Feet Road, near CMH Road Metro, Indiranagar',
    lat: 12.9784,
    lng: 77.6408,
    status: 'Pending',
    daysBack: 2, // Overdue since Garbage SLA is 24h
    isOverdue: true,
    supports: 4,
  },
  {
    title: 'BWSSB pipeline water leakage flooding street',
    description: 'Continuous clean water gushing out from an underground main pipe near ITPL Main Road.',
    category: 'Water Leakage',
    area: 'Whitefield',
    address: 'ITPL Main Road, near Hope Farm Junction, Whitefield',
    lat: 12.9698,
    lng: 77.7499,
    status: 'Pending',
    daysBack: 3, // Overdue since Water Leakage SLA is 48h
    isOverdue: true,
    supports: 8,
  },
  {
    title: 'Streetlights non-functional along 4th Block Park',
    description: 'Six consecutive LED streetlights have been off for a week, leaving pedestrians in complete darkness.',
    category: 'Streetlight',
    area: 'Jayanagar',
    address: '11th Main Road, Jayanagar 4th Block',
    lat: 12.9299,
    lng: 77.5824,
    status: 'Resolved',
    daysBack: 10,
    rating: 5,
    feedbackComment: 'BESCOM team replaced the faulty relay switch within two days. Great work!',
    supports: 3,
  },
  {
    title: 'Blocked storm water drain causing waterlogging',
    description: 'Silt and plastic debris have completely choked the roadside drain near 27th Main.',
    category: 'Drainage',
    area: 'HSR Layout',
    address: '27th Main Road, Sector 1, HSR Layout',
    lat: 12.9116,
    lng: 77.6389,
    status: 'In Progress',
    daysBack: 1,
    supports: 5,
  },
  {
    title: 'Broken footpath slabs outside Malleshwaram Circle',
    description: 'Uneven and shattered concrete slabs pose a tripping hazard for senior citizens walking to the market.',
    category: 'Other',
    area: 'Malleshwaram',
    address: 'Sampige Road, 8th Cross, Malleshwaram',
    lat: 13.0031,
    lng: 77.5643,
    status: 'Pending',
    daysBack: 1,
    supports: 2,
  },
  {
    title: 'Cratered asphalt near Marathahalli Bridge ramp',
    description: 'Heavy buses have worn down the service road surface creating multiple potholes.',
    category: 'Pothole',
    area: 'Marathahalli',
    address: 'Outer Ring Road Service Road, Marathahalli',
    lat: 12.9591,
    lng: 77.6974,
    status: 'Pending',
    daysBack: 4, // Overdue > 72h
    isOverdue: true,
    supports: 9,
  },
  {
    title: 'Overflowing community bin near Neeladri Road',
    description: 'Wet and dry waste mixed and spilling onto the carriageway outside apartment gates.',
    category: 'Garbage',
    area: 'Electronic City',
    address: 'Neeladri Road, Phase 1, Electronic City',
    lat: 12.8452,
    lng: 77.6602,
    status: 'Resolved',
    daysBack: 7,
    rating: 4,
    feedbackComment: 'Cleared promptly after escalation, please schedule morning pickup regularly.',
    supports: 3,
  },
  {
    title: 'Leaking water valve near JP Nagar 6th Phase',
    description: 'Potable water leaking steadily from the junction valve box during morning supply hours.',
    category: 'Water Leakage',
    area: 'JP Nagar',
    address: '15th Cross, JP Nagar 6th Phase',
    lat: 12.9063,
    lng: 77.5857,
    status: 'In Progress',
    daysBack: 1,
    supports: 2,
  },
  {
    title: 'Flickering high-mast streetlight at Yelahanka New Town',
    description: 'High-mast pole near the bus terminus flickers constantly and goes dark after midnight.',
    category: 'Streetlight',
    area: 'Yelahanka',
    address: 'Major Sandeep Unnikrishnan Road, Yelahanka New Town',
    lat: 13.1007,
    lng: 77.5963,
    status: 'Pending',
    daysBack: 1,
    supports: 1,
  },
  {
    title: 'Open manhole cover on Ring Road service lane',
    description: 'Drainage inspection cover is damaged and partially open near Kathriguppe signal.',
    category: 'Drainage',
    area: 'Banashankari',
    address: 'Outer Ring Road, Banashankari 3rd Stage',
    lat: 12.9255,
    lng: 77.5468,
    status: 'Pending',
    daysBack: 3, // Overdue > 48h
    isOverdue: true,
    supports: 7,
  },
  {
    title: 'Road cave-in near Rajajinagar Metro entrance',
    description: 'About 2-foot wide depression formed right beside the pedestrian crossing.',
    category: 'Pothole',
    area: 'Rajajinagar',
    address: 'Dr Rajkumar Road, 2nd Block, Rajajinagar',
    lat: 12.9982,
    lng: 77.553,
    status: 'Resolved',
    daysBack: 14,
    rating: 5,
    feedbackComment: 'Repaired with cold mix and resurfaced neatly.',
    supports: 4,
  },
  {
    title: 'Blackspot dumping behind BTM Water Tank',
    description: 'Construction debris and household waste dumped overnight on the vacant corner plot.',
    category: 'Garbage',
    area: 'BTM Layout',
    address: '16th Main Road, BTM Layout 2nd Stage',
    lat: 12.9166,
    lng: 77.6101,
    status: 'In Progress',
    daysBack: 1,
    supports: 4,
  },
  {
    title: 'Burst feeder pipe near Hebbal Flyover loop',
    description: 'Low water pressure in adjacent lanes due to major leak along the feeder line.',
    category: 'Water Leakage',
    area: 'Hebbal',
    address: 'Bellary Road Service Lane, Hebbal',
    lat: 13.0358,
    lng: 77.597,
    status: 'Resolved',
    daysBack: 9,
    rating: 4,
    feedbackComment: 'Pipe clamp installed and water supply restored.',
    supports: 5,
  },
  {
    title: 'Dark stretch on Bull Temple Road',
    description: 'Transformer trip caused an entire block of streetlights to remain off since Tuesday.',
    category: 'Streetlight',
    area: 'Basavanagudi',
    address: 'Bull Temple Road, near Bugle Rock Park, Basavanagudi',
    lat: 12.9406,
    lng: 77.5738,
    status: 'In Progress',
    daysBack: 2,
    supports: 3,
  },
  {
    title: 'Stagnant rainwater in Koramangala 6th Block drain',
    description: 'Mosquito breeding risk due to blocked cross-drain near Bethany School.',
    category: 'Drainage',
    area: 'Koramangala',
    address: '2nd Cross, Koramangala 6th Block',
    lat: 12.9389,
    lng: 77.6201,
    status: 'Resolved',
    daysBack: 12,
    rating: 5,
    feedbackComment: 'Desilting van cleared the blockage within 24 hours.',
    supports: 2,
  },
  {
    title: 'Pothole cluster near Indiranagar BDA Complex',
    description: 'Series of sharp potholes right after the speed breaker near BDA complex.',
    category: 'Pothole',
    area: 'Indiranagar',
    address: '12th Main Road, HAL 2nd Stage, Indiranagar',
    lat: 12.9718,
    lng: 77.6412,
    status: 'Pending',
    daysBack: 1,
    supports: 6,
  },
  {
    title: 'Dry waste collection missed in Whitefield',
    description: 'Auto tipper has not covered ECC Road lane for four days.',
    category: 'Garbage',
    area: 'Whitefield',
    address: 'ECC Road, Pattandur Agrahara, Whitefield',
    lat: 12.9762,
    lng: 77.7365,
    status: 'Resolved',
    daysBack: 6,
    rating: 3,
    feedbackComment: 'Collected after complaint, hoping for consistent schedule.',
    supports: 2,
  },
  {
    title: 'Fallen tree branch blocking footpath',
    description: 'A dried avenue tree branch snapped during wind and is obstructing half the sidewalk.',
    category: 'Other',
    area: 'Jayanagar',
    address: '4th T Block, 30th Cross, Jayanagar',
    lat: 12.9237,
    lng: 77.5891,
    status: 'Resolved',
    daysBack: 16,
    rating: 5,
    feedbackComment: 'Forest cell cleared it the very next morning.',
    supports: 1,
  },
  {
    title: 'Damaged streetlamp pole near Agara Lake',
    description: 'Leaning streetlight pole after minor vehicle collision; exposed wires visible at base.',
    category: 'Streetlight',
    area: 'HSR Layout',
    address: 'Outer Ring Road, near Agara Lake Park',
    lat: 12.9219,
    lng: 77.6418,
    status: 'Pending',
    daysBack: 4, // Overdue > 72h
    isOverdue: true,
    supports: 7,
  },
  {
    title: 'Sewage overflow mixing into storm drain',
    description: 'Foul sewage backing up from chamber near 18th Cross Malleshwaram.',
    category: 'Drainage',
    area: 'Malleshwaram',
    address: 'Margosa Road, 18th Cross, Malleshwaram',
    lat: 13.0085,
    lng: 77.5701,
    status: 'In Progress',
    daysBack: 1,
    supports: 4,
  },
  {
    title: 'Water meter chamber leaking heavily',
    description: 'Commercial complex main meter joint is leaking continuously onto the road.',
    category: 'Water Leakage',
    area: 'Koramangala',
    address: '100 Feet Road, Koramangala 1st Block',
    lat: 12.9279,
    lng: 77.6324,
    status: 'Pending',
    daysBack: 0.5,
    supports: 2,
  },
  {
    title: 'Uneven manhole patch on Kundalahalli Main Road',
    description: 'Protruding concrete around utility cover damaging car undercarriages.',
    category: 'Pothole',
    area: 'Marathahalli',
    address: 'Kundalahalli Gate, Whitefield Main Road',
    lat: 12.9615,
    lng: 77.7161,
    status: 'In Progress',
    daysBack: 2,
    supports: 5,
  },
  {
    title: 'Illegal flex banners obstructing traffic signal',
    description: 'Large vinyl hoardings tied to signal post blocking visibility at junction.',
    category: 'Other',
    area: 'BTM Layout',
    address: 'Udupi Garden Signal, BTM Layout',
    lat: 12.9175,
    lng: 77.6143,
    status: 'Resolved',
    daysBack: 11,
    rating: 4,
    feedbackComment: 'Banners removed promptly.',
    supports: 2,
  },
  {
    title: 'Overflowing drain near Electronic City Toll',
    description: 'Blocked culvert causing ankle-deep water accumulation during evening showers.',
    category: 'Drainage',
    area: 'Electronic City',
    address: 'Hosur Road Service Lane, Electronic City Phase 1',
    lat: 12.8511,
    lng: 77.6649,
    status: 'Pending',
    daysBack: 1,
    supports: 3,
  },
];

const seedDatabase = async ({ closeConnection = true, includeSamples = false } = {}) => {
  try {
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }

    console.log('Clearing existing Users, Complaints, and Notifications...');
    await Promise.all([
      User.deleteMany({}),
      Complaint.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    console.log('Creating Admin, Department Officials, and Citizens...');
    const admin = await User.create({
      name: 'Kavya Rao (BBMP Admin)',
      email: 'admin@bengalurucivic.in',
      password: 'Password@123',
      role: ROLES.ADMIN,
      phone: '+91 98450 00001',
    });

    const officialsData = [
      {
        name: 'Ramesh Gowda',
        email: 'roads@bengalurucivic.in',
        department: 'Roads & Infrastructure',
        phone: '+91 98450 10001',
      },
      {
        name: 'Lakshmi Devi',
        email: 'waste@bengalurucivic.in',
        department: 'Solid Waste Management',
        phone: '+91 98450 10002',
      },
      {
        name: 'Suresh Murthy',
        email: 'water@bengalurucivic.in',
        department: 'Water Supply (BWSSB)',
        phone: '+91 98450 10003',
      },
      {
        name: 'Anitha Kulkarni',
        email: 'power@bengalurucivic.in',
        department: 'Electricity (BESCOM)',
        phone: '+91 98450 10004',
      },
      {
        name: 'Prakash Shetty',
        email: 'drain@bengalurucivic.in',
        department: 'Storm Water Drain',
        phone: '+91 98450 10005',
      },
      {
        name: 'Vikram Hegde',
        email: 'general@bengalurucivic.in',
        department: 'General/Admin',
        phone: '+91 98450 10006',
      },
    ];

    const officials = [];
    for (const o of officialsData) {
      const createdOfficial = await User.create({
        ...o,
        password: 'Password@123',
        role: ROLES.OFFICIAL,
      });
      officials.push(createdOfficial);
    }

    const officialByDept = {};
    for (const o of officials) {
      officialByDept[o.department] = o;
    }

    const citizen1 = await User.create({
      name: 'Arjun Nair',
      email: 'arjun@citizen.in',
      password: 'Password@123',
      role: ROLES.CITIZEN,
      phone: '+91 99001 22334',
    });

    const citizen2 = await User.create({
      name: 'Meera Krishnan',
      email: 'meera@citizen.in',
      password: 'Password@123',
      role: ROLES.CITIZEN,
      phone: '+91 99002 33445',
    });

    const sampleComplaints = includeSamples ? SAMPLE_COMPLAINTS : [];
    if (includeSamples) {
      console.log(
        `Creating ${sampleComplaints.length} sample Bengaluru complaints...`
      );
    } else {
      console.log(
        'Skipping sample complaints (empty board). Run npm run seed:sample to load demo data.'
      );
    }

    const createdComplaints = [];

    for (let i = 0; i < sampleComplaints.length; i++) {
      const item = sampleComplaints[i];
      const creator = i % 2 === 0 ? citizen1 : citizen2;
      const otherCitizen = i % 2 === 0 ? citizen2 : citizen1;
      const department = CATEGORY_TO_DEPARTMENT[item.category];
      const assignedOfficial = officialByDept[department];
      const createdAt = daysAgo(item.daysBack);
      const slaHours = CATEGORY_SLA_HOURS[item.category] || 72;
      const slaDeadline = new Date(createdAt.getTime() + slaHours * 60 * 60 * 1000);

      const history = [
        {
          status: 'Pending',
          changedBy: creator._id,
          remark: `Complaint submitted and auto-routed to ${department}`,
          timestamp: createdAt,
        },
      ];

      if (item.status === 'In Progress' || item.status === 'Resolved') {
        history.push({
          status: 'In Progress',
          changedBy: assignedOfficial._id,
          remark: 'Field inspection scheduled and repair crew dispatched.',
          timestamp: new Date(createdAt.getTime() + 6 * 60 * 60 * 1000),
        });
      }

      if (item.isOverdue && item.status !== 'Resolved') {
        history.push({
          status: 'Escalated',
          changedBy: null,
          remark: 'SLA deadline exceeded — automatically flagged as escalated/overdue',
          timestamp: new Date(slaDeadline.getTime() + 15 * 60 * 1000),
        });
      }

      let resolvedAt = null;
      if (item.status === 'Resolved') {
        resolvedAt = new Date(createdAt.getTime() + 20 * 60 * 60 * 1000);
        history.push({
          status: 'Resolved',
          changedBy: assignedOfficial._id,
          remark: 'Issue fixed and verified on site.',
          timestamp: resolvedAt,
        });
      }

      const supporters = item.supports > 0 ? [otherCitizen._id] : [];

      const doc = await Complaint.create({
        title: item.title,
        description: item.description,
        category: item.category,
        location: {
          type: 'Point',
          coordinates: [item.lng, item.lat],
        },
        address: item.address,
        area: item.area,
        status: item.status,
        statusHistory: history,
        department,
        assignedTo: item.status !== 'Pending' ? assignedOfficial._id : null,
        supporters,
        supportCount: item.supports || 0,
        slaDeadline,
        isOverdue: Boolean(item.isOverdue && item.status !== 'Resolved'),
        escalatedAt:
          item.isOverdue && item.status !== 'Resolved'
            ? new Date(slaDeadline.getTime() + 15 * 60 * 1000)
            : null,
        resolvedAt,
        createdBy: creator._id,
        feedback: item.rating
          ? {
              rating: item.rating,
              comment: item.feedbackComment || '',
              submittedAt: hoursAgo(4),
            }
          : undefined,
        createdAt,
        updatedAt: resolvedAt || createdAt,
      });

      createdComplaints.push(doc);
    }

    // Seed sample notifications only when sample complaints exist.
    const overdueSample = createdComplaints.find((c) => c.isOverdue);
    const resolvedSample = createdComplaints.find((c) => c.status === 'Resolved');

    if (overdueSample && resolvedSample) {
      await Notification.insertMany([
        {
          user: admin._id,
          message: `SLA Escalation: "${overdueSample.title}" (${overdueSample.area}) is overdue!`,
          type: NOTIFICATION_TYPES.COMPLAINT_ESCALATED,
          complaintId: overdueSample._id,
          isRead: false,
        },
        {
          user: citizen1._id,
          message: `Your complaint "${resolvedSample.title}" has been marked Resolved! Please share your feedback.`,
          type: NOTIFICATION_TYPES.COMPLAINT_RESOLVED,
          complaintId: resolvedSample._id,
          isRead: false,
        },
        {
          user: officialByDept['Roads & Infrastructure']._id,
          message: `New Pothole complaint "${createdComplaints[0].title}" reported in ${createdComplaints[0].area}.`,
          type: NOTIFICATION_TYPES.COMPLAINT_SUBMITTED,
          complaintId: createdComplaints[0]._id,
          isRead: false,
        },
      ]);
    }

    const sampleSummary = createdComplaints.length
      ? `${createdComplaints.length} sample complaints`
      : 'an empty complaint board';
    console.log(
      `Seed complete! Created ${sampleSummary}, ${officials.length} officials, 1 admin, 2 citizens.`
    );
    console.log('\nDemo Credentials (Password for all: Password@123):');
    console.log('  Admin    : admin@bengalurucivic.in');
    console.log('  Official : roads@bengalurucivic.in (Roads & Infrastructure)');
    console.log('  Official : waste@bengalurucivic.in (Solid Waste Management)');
    console.log('  Official : water@bengalurucivic.in (Water Supply BWSSB)');
    console.log('  Official : power@bengalurucivic.in (Electricity BESCOM)');
    console.log('  Official : drain@bengalurucivic.in (Storm Water Drain)');
    console.log('  Official : general@bengalurucivic.in (General/Admin)');
    console.log('  Citizen 1: arjun@citizen.in');
    console.log('  Citizen 2: meera@citizen.in');

    if (closeConnection) {
      await mongoose.connection.close();
      process.exit(0);
    }
  } catch (err) {
    console.error('Seed failed:', err);
    if (closeConnection) {
      process.exit(1);
    }
    throw err;
  }
};

if (require.main === module) {
  seedDatabase({
    closeConnection: true,
    includeSamples: process.argv.includes('--sample'),
  });
}

module.exports = { seedDatabase };

