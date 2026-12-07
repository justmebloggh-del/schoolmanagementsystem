export interface HelpGuide {
  slug: string;
  title: string;
  summary: string;
  steps: string[];
}

export const HELP_GUIDES: HelpGuide[] = [
  {
    slug: "accept-your-invitation",
    title: "Accept your invitation",
    summary: "Join your school on Gaffer from the email you were sent.",
    steps: [
      "Open the invitation email from your school and tap the link.",
      "Check that your name and school are correct.",
      "Choose a password of at least 8 characters and confirm it.",
      "Sign in. You land on the screens that match your role.",
    ],
  },
  {
    slug: "create-a-fee-structure",
    title: "Create a fee structure",
    summary: "Set the fees each class pays for a term.",
    steps: [
      "Go to Finance and choose Fee structures.",
      "Pick the class and the term.",
      "Add each item, such as tuition, feeding, transport and books, with its amount.",
      "Save. Confirm the schedule before the term begins so invoices are right.",
    ],
  },
  {
    slug: "enrol-a-student-and-invite-parents",
    title: "Enrol a student and invite their parents",
    summary: "Add a child to a class and let their family sign in.",
    steps: [
      "Open Admissions and choose the applicant, or go to Students and choose New student.",
      "Pick the class and fill in the child's details.",
      "Add the main guardian's name and email. Add a second guardian if you like.",
      "Save. The child joins the class list and each guardian gets an invitation email.",
    ],
  },
  {
    slug: "enter-scores-and-release-reports",
    title: "Enter scores and release reports",
    summary: "Go from class scores to terminal reports in the parents' hands.",
    steps: [
      "Open Examinations and choose your class and subject.",
      "Enter class scores during the term and exam scores in exam week. Totals and grades update as you type.",
      "Class teachers add remarks. The head reviews and approves each report.",
      "Correct any mistakes, then press Release. Parents are emailed and the report appears in their portal.",
    ],
  },
  {
    slug: "invite-administrators-and-teachers",
    title: "Invite administrators and teachers",
    summary: "Give your staff access that matches their job.",
    steps: [
      "Open Staff and choose Add staff.",
      "Enter their name and email, then choose a role.",
      "Assign classes and subjects to teachers.",
      "Send the invitation. They accept and set their own password.",
    ],
  },
  {
    slug: "record-a-sickness-or-incident",
    title: "Record a sickness or incident",
    summary: "Keep a dated record and tell parents the same day.",
    steps: [
      "Open Health centre and choose New record.",
      "Choose the child and say what happened and what was done.",
      "For an incident, add the place and set a status such as Awaiting sign-off.",
      "Save and notify the parents.",
    ],
  },
  {
    slug: "reset-your-password",
    title: "Reset your password",
    summary: "Get back in if you forget your password.",
    steps: [
      "On the sign-in page choose Forgot password.",
      "Enter your email and check your inbox for the reset link.",
      "Open the link and choose a new password.",
    ],
  },
  {
    slug: "take-the-daily-register",
    title: "Take the daily register",
    summary: "Mark a whole class in a few taps on your phone.",
    steps: [
      "Open Attendance and choose your class.",
      "Tap each child to mark present, absent, late or sick. Everyone starts as present.",
      "Submit. Parents of absent or sick children are told straight away.",
      "To correct a mark, reopen the day and change it. Changes are logged.",
    ],
  },
  {
    slug: "what-parents-see-in-the-portal",
    title: "What parents see in the portal",
    summary: "Understand the parent view before you invite families.",
    steps: [
      "One sign-in covers all of a family's children.",
      "For each child they see fees, payments, attendance and results.",
      "They see the school's own payment details and can upload proof of payment.",
      "Released terminal reports stay in the portal for good.",
      "Fees never pass through Gaffer. Parents pay the school directly.",
    ],
  },
];
