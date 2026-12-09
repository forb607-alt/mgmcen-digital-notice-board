const { hashPassword } = require('./utils/auth');

function buildInitialSeedData() {
  const users = [
    {
      id: 1,
      full_name: 'MGMCEN Admin',
      email: 'admindemo@mgmcen.ac.in',
      prn_number: 'ADMINDEMO',
      phone: '9422001100',
      branch: 'ADMIN',
      academic_year: 'STAFF',
      role: 'admin',
      password_hash: hashPassword('admindemo'),
      created_at: '2026-09-01T09:00:00.000Z',
    },
    {
      id: 2,
      full_name: 'Rohan Sharma',
      email: 'studentdemo@mgmcen.ac.in',
      prn_number: 'STUDENTDEMO',
      phone: '9876543210',
      branch: 'CSE',
      academic_year: 'SY',
      role: 'student',
      password_hash: hashPassword('studentdemo'),
      created_at: '2026-09-02T10:00:00.000Z',
    },
    {
      id: 3,
      full_name: 'Aarav Kulkarni',
      email: 'student@mgmcen.ac.in',
      prn_number: '2025BCS042',
      phone: '9823456789',
      branch: 'CSE',
      academic_year: 'SY',
      role: 'student',
      password_hash: hashPassword('Student@2026'),
      created_at: '2026-09-03T10:00:00.000Z',
    },
  ];

  const notices = [
    {
      id: 1,
      title: 'Internal Assessment Examination',
      summary: 'Schedule and instructions for the upcoming internal assessment examination.',
      content:
        'All Second Year (SY) and Third Year (TY) B.Tech students are informed that Internal Assessment Examination (CA-I) will start from next week. Please carry your college ID card and report 15 minutes early to your allotted classroom.',
      category: 'Examination',
      branch: 'ALL',
      notice_date: '2026-09-11',
      posted_by_name: 'MGMCEN Admin',
      created_at: '2026-09-11T09:00:00.000Z',
    },
    {
      id: 2,
      title: 'WAD Project Submission',
      summary: 'Students are requested to complete and submit their Web Application Development projects.',
      content:
        'Second Year B.Tech CSE students must complete and submit their Web Application Development (WAD) mini-project along with working frontend, backend server, registration system, and database schema in Lab-2.',
      category: 'Academic',
      branch: 'CSE',
      notice_date: '2026-09-10',
      posted_by_name: 'MGMCEN Admin',
      created_at: '2026-09-10T11:30:00.000Z',
    },
    {
      id: 3,
      title: 'Technical Event Registration',
      summary: 'Registration is now open for upcoming technical events and competitions.',
      content:
        'Online registration is open for TechNova 2026, Web Design Challenge, and Coding Contest. Visit the Events page to register using your PRN number and branch.',
      category: 'Events',
      branch: 'ALL',
      notice_date: '2026-09-08',
      posted_by_name: 'MGMCEN Admin',
      created_at: '2026-09-08T14:00:00.000Z',
    },
    {
      id: 4,
      title: "Teachers' Day Celebration",
      summary: "Information regarding the Teachers' Day celebration and student activities.",
      content:
        "All students are invited to attend the Teachers' Day celebration at the MGMCEN Auditorium starting at 10:30 AM. Student volunteers should report at 9:30 AM.",
      category: 'General',
      branch: 'ALL',
      notice_date: '2026-09-05',
      posted_by_name: 'MGMCEN Admin',
      created_at: '2026-09-05T08:45:00.000Z',
    },
  ];

  const events = [
    {
      id: 1,
      title: 'TechNova 2026 - Web Design & Coding Event',
      description: 'Build a creative college web project using HTML, CSS, JavaScript, and Node.js. Open to all students.',
      event_date: '2026-12-18',
      event_time: '10:00 AM - 04:00 PM',
      venue: 'CSE Seminar Hall',
      organizer: 'Department of CSE',
      max_seats: 100,
      created_at: '2026-09-08T10:00:00.000Z',
    },
    {
      id: 2,
      title: 'Hands-on SQL & Backend Workshop',
      description: 'Learn how to connect HTML forms to an Express server and MySQL database from scratch.',
      event_date: '2026-12-22',
      event_time: '11:00 AM - 03:00 PM',
      venue: 'Software Lab 1',
      organizer: 'CSI Student Chapter',
      max_seats: 80,
      created_at: '2026-09-09T11:00:00.000Z',
    },
    {
      id: 3,
      title: 'MGMCEN Annual Cultural Gathering',
      description: 'Music, drama, and student talent activities at the college auditorium.',
      event_date: '2027-01-10',
      event_time: '11:00 AM - 05:00 PM',
      venue: 'College Auditorium',
      organizer: 'Student Council',
      max_seats: 250,
      created_at: '2026-09-10T10:00:00.000Z',
    },
  ];

  const event_registrations = [
    {
      id: 1,
      ticket_code: 'MGMCEN-EVT-1001',
      event_id: 1,
      user_id: 2,
      full_name: 'Rohan Sharma',
      prn_number: 'STUDENTDEMO',
      email: 'studentdemo@mgmcen.ac.in',
      phone: '9876543210',
      branch: 'CSE',
      academic_year: 'SY',
      registered_at: '2026-09-12T10:00:00.000Z',
    },
  ];

  const contact_messages = [
    {
      id: 1,
      name: 'Rohan Sharma',
      email: 'studentdemo@mgmcen.ac.in',
      subject: 'Regarding WAD Project Lab Timing',
      message: 'Please confirm the lab timing for SY CSE batch A1 submission.',
      created_at: '2026-09-14T10:30:00.000Z',
    },
  ];

  return { users, notices, events, event_registrations, contact_messages };
}

module.exports = { buildInitialSeedData };
