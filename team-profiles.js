/*
  TEETOP ORB — TEAM PROFILE CONTENT
  ---------------------------------
  Edit profile text and portrait URLs in this file.
  To add staff, add another object inside the staff array.
  Keep biographies accurate and approved by each person.

  The Board of Advisors has 2 profiles.
  The Administrator has 1 profile.
  The Executive Council has 2 profiles.
  The staff array accepts any number of profiles.
*/
const ELIZABETH_SOCIAL_LINKS = [
  { platform: "facebook", label: "Facebook", url: "https://www.facebook.com/share/1CPhBqhxEP/" },
  { platform: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/elizabeth-owoeye-76503a336/" },
  { platform: "instagram", label: "Instagram", url: "https://www.instagram.com/elizabeth_owooye/" },
  { platform: "tiktok", label: "TikTok", url: "https://www.tiktok.com/@elizabeth_owooye" }
];

window.TEETOP_TEAM_PROFILES = {
  advisors: [
    {
      name: "Dorcas Funmi Adetona",
      position: "Board Advisor",
      bio: "As a Board Advisor, Dorcas Funmi Adetona provides valuable guidance and strategic support to the academy's leadership. Her experience, wisdom and commitment to personal development contribute to strengthening the academy's vision, values and long-term growth.",
      imageUrl: "https://teetop-orb.github.io/web/assets/MRS%20Dorcas%20Funmi%20Adetona.png"
    },
    {
      name: "Ayanfe Olaoluwa Moses",
      position: "Board Advisor",
      bio: "As a Board Advisor, Ayanfe Olaoluwa Moses offers valuable guidance, wisdom and mentorship that contribute to the academy's vision and growth. Beyond his advisory role, he serves as a mentor and father figure, providing encouragement, experience and thoughtful direction. His commitment to nurturing people, sharing knowledge and supporting purposeful leadership makes him an invaluable part of the academy's journey towards building a strong foundation and creating lasting impact.",
      imageUrl: "https://teetop-orb.github.io/web/assets/Ayanfe%20Olaoluwa%20Moses.png"
    }
  ],
  administrator: [
    {
      name: "Elizabeth Owoeye",
      position: "Administrator",
      bio: "At the centre of the academy's daily coordination, Elizabeth helps make the student experience clear, organised and welcoming. From communication to the details that keep activities moving, her administrative role supports an environment where learners can focus on progress.",
      imageUrl: "https://teetop-orb.github.io/web/assets/admin image.jpg"
    }
  ],
  executive: [
    {
      name: "Elizabeth Owoeye",
      position: "Founder/CEO",
      bio: "As the Founder and Chief Executive Officer (CEO), Elizabeth provides strategic leadership and direction for the academy. She oversees its vision, growth and overall operations, ensuring that its goals, programmes and daily activities align with its mission of delivering practical, accessible and impactful learning experiences. Her leadership is driven by a commitment to empowering learners, developing talent and creating opportunities for individuals to build skills, confidence and a better future.",
      imageUrl: "https://teetop-orb.github.io/web/assets/Elizabeth%20Owoeye.png",
      socialLinks: ELIZABETH_SOCIAL_LINKS
    },
    {
      name: "Kolapo Owoeye",
      position: "Managing Director",
      bio: "As the Managing Director, Kolapo plays a key role in driving the academy's strategic objectives and overseeing its day-to-day operations. He provides leadership in coordinating activities, implementing policies and ensuring that the academy's programmes and initiatives are executed effectively. His commitment to sound management, teamwork and sustainable growth helps translate the academy's vision into meaningful results while maintaining a strong focus on delivering quality learning experiences.",
      imageUrl: "https://teetop-orb.github.io/web/assets/Kolapo%20Owoeye.jpg",
      socialLinks: [
        { platform: "facebook", label: "Facebook", url: "https://www.facebook.com/share/19s4JcvGvo/?mibextid=wwXIfr" },
        { platform: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/kolapoowoeye?utm_source=share_via&utm_content=profile&utm_medium=member_ios" },
        { platform: "instagram", label: "Instagram", url: "https://www.instagram.com/owoeyetobiloba2?avpt=OWE2MjdzcXY3dW52&utm_source=qr" },
        { platform: "x", label: "X", url: "https://x.com/kolapoowoeye?s=21" }
      ]
    }
  ],
  staff: [
    {
      name: "Olamilekan Muraina",
      position: "Technology & Digital Innovation",
      bio: "Olamilekan Muraina is a technology-driven creative professional, entrepreneur and founder of Freelankarx. With a keen interest in digital innovation, web development, creative solutions and emerging technologies, he is passionate about transforming ideas into meaningful digital experiences. He brings together creativity, technical thinking and an entrepreneurial mindset to support innovation, learning and digital advancement.",
      imageUrl: "https://teetop-orb.github.io/web/assets/Analysis output 1 (1).png"
    }
  ]
};
