/*
  TEETOP ORB — TEAM PROFILE CONTENT
  ---------------------------------
  Add approved staff and leadership details here.
  For every person, add an object with:
    name: "Person's approved display name",
    position: "Their role or position",
    bio: "A short approved introduction",
    imageUrl: "https://.../portrait.jpg"

  Use a direct public HTTPS image URL (JPG, PNG or WebP).
  Leave imageUrl empty until an approved portrait is ready.
  Do not publish anyone's photo or biography without permission.

  The Board of Advisors has 2 profiles.
  The Administrator has 1 profile.
  The Executive Council has 2 profiles.
  Add as many staff objects as needed to the staff array.
*/
window.TEETOP_TEAM_PROFILES = {
  advisors: [
    { name: "Dorcas Funmi Adetona", position: "Board Advisor", bio: "Hello", imageUrl: "http://teetop-orb.github.io/web/assets/MRS%20Dorcas%20Funmi%20Adetona.png" },
    { name: "Ayanfe Olaoluwa Moses", position: "Board Advisor", bio: "Hello", imageUrl: "https://teetop-orb.github.io/web/assets/Ayanfe%20Olaoluwa%20Moses.png" }
  ],
  administrator: [
    { name: "Elizabeth Owoeye", position: "Administrator", bio: "", imageUrl: "https://teetop-orb.github.io/web/assets/Elizabeth%20Owoeye.png" }
  ],
  executive: [
    { name: "Kolapo Owoeye Owoeye", position: "Executive Council", bio: "", imageUrl: "https://teetop-orb.github.io/web/assets/Kolapo%20Owoeye.jpg" },
    { name: "Elizabeth Owoeye", position: "Executive Council", bio: "", imageUrl: "https://teetop-orb.github.io/web/assets/Elizabeth%20Owoeye.png" }
  ],
  staff: [
    // Add staff profiles below. Duplicate this object for each new person:
    // { name: "Full Name", position: "Staff Role", bio: "Short biography", imageUrl: "https://example.com/portrait.jpg" }
  ]
};
