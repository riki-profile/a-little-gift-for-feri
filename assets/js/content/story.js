// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to personalise the gift.
//
//  PHOTOS: paste a Google Drive share link OR a local path into `src`.
//    • Drive:  "https://drive.google.com/file/d/XXXXXXXX/view?usp=sharing"
//              (the file must be shared as "Anyone with the link")
//    • Local:  "assets/photos/old-01.jpg"   (most reliable)
//  Leave `src` empty ("") while a photo is still pending.
//
//  MUSIC: same idea. A local MP3 in assets/music/ is the most reliable;
//  Drive links often refuse to stream. Leave src "" for no music button.
// ─────────────────────────────────────────────────────────────
window.STORY = {
  recipient: "Feri",
  sender: "Riki",
  reunionDate: "", // optional, e.g. "29 November 2026" — shown on the opening envelope

  book: {
    title: "Still Rooting for You",
    subtitle: "A small keepsake",
    contentsTitle: "Contents",
    turnHint: "Tap the edge of a page, swipe, or use the arrow keys to turn.",
    endNote: "Still rooting for you.",
  },

  opening: {
    lines: [
      "Hey, old friend.",
      "I didn't know what to give you yesterday.",
      "So I made you something instead.",
    ],
    cta: "Open your gift →",
    shortcut: "Go to your letters",
  },

  scrapbook: {
    kicker: "02 — Somewhere between then and now",
    heading: "Three photos, countless memories.",
    aside: "Years of friendship and somehow this is our entire photo collection. Haha.",
    salutation: "Dear Feri,",
    spreads: [
      {
        label: "Back then",
        photo: { src: "https://drive.google.com/file/d/12jnnUFiGeZVn0fvz8OxHqge8QDBTkF37/view?usp=sharing", alt: "Riki and Feri during college", caption: "" },
        paragraphs: [
          "It's funny, but I genuinely don't remember how we became friends. Haha.",
          "All I remember is that our paths crossed several times during our TPB days, whether it was through group projects, Gamais, or activities at Salman. Somehow, somewhere along the way, we became friends.",
          "Maybe it was because neither of us came from a big city, or perhaps it was your calm and easygoing personality that made me feel comfortable around you. Whatever the reason was, I'm glad it happened.",
        ],
      },
      {
        label: "The good old days",
        photo: { src: "https://drive.google.com/file/d/1wDBWmxYVSZkr3l3GcY796HiiK2qlRdfr/view?usp=sharing", alt: "Riki and Feri, an old photo from their ITB days", caption: "" },
        paragraphs: [
          "One thing I've always admired about you is how smart, hardworking, and focused you are. It amazed me how you had such a structured approach to achieving your long-term goals. You seemed to know where you wanted to go and what steps you needed to take to get there.",
          "Meanwhile, there was me, just trying to survive college life. Hahaha.",
          "But I also know that being you hasn't always been easy. Behind all those qualities that I admire, there are struggles that not everyone gets to see. Having to make the most of limited resources, dealing with your own worries and anxiety, and figuring out so many things on your own.",
          "And for that, I admire you even more.",
        ],
      },
      {
        label: "Somewhere along the way",
        photo: { src: "https://drive.google.com/file/d/1DVq2IKkXpGEz-KGWIkILfPxniKDUQ9fC/view?usp=sharing", alt: "Riki and Feri, an old photo together", caption: "" },
        paragraphs: [
          "I know there might be times when you look back at the decisions you've made and wonder whether you made the right choices. Maybe sometimes things don't feel quite right, or you wish you had done something differently.",
          "But believe me, Fer, you made those decisions based on what you knew, what you had, and the circumstances you were facing at that moment. You were trying to do what you genuinely believed was best.",
          "So please, don't spend too much of your life regretting those decisions. Be a little kinder to yourself.",
          "And even if some of those decisions turn out to be mistakes, I believe you'll find your way again, InsyaAllah. You don't have to get everything right to eventually find yourself in a good place.",
        ],
      },
    ],
    continuation: {
      label: "Until next time",
      paragraphs: [
        "Anyway, I was genuinely surprised when you reached out to me after all these years.",
        "Honestly, I was a little confused and didn't quite know how to react at first. But deep down, I was really happy to know that you still remembered me and considered me a friend.",
        "Hopefully, that will continue for a long time. Haha.",
        "It's nice that we finally got to catch up again after so many years since our time at ITB. Come to think of it, I don't think I even have a picture with you from our graduation.",
        "Considering how far you've been living and how much you've had to figure out along the way, I know your journey hasn't always been an easy one. But I hope you take a moment every now and then to appreciate how far you've come.",
        "You've done great, Fer. I really mean that.",
        "We might not have that many photos or memories documented from our college days, but hopefully, we'll have more opportunities to create new ones in the years ahead.",
        "Thank you again for reaching out. It probably seemed like a simple thing to do, but it meant more to me than you might realize.",
        "I'm genuinely grateful that I got to know you.",
        "May Allah ease your affairs, bless every step of your journey, grant you peace in your heart, and guide you towards everything that is good for you, both in this life and the hereafter.",
        "I hope our paths continue to cross, wherever life takes us next.",
        "Until then, just know that somewhere out there, an old college friend is still rooting for you.",
      ],
    },
    signoff: "Your old friend,",
    signature: "Riki",
    transition: "And because I won't always be there for every chapter, I left you a few little reminders for the road ahead.",
  },

  openWhen: {
    kicker: "03 — Open when you need this",
    // heading + intro come from the messages TXT
  },

  closing: {
    kicker: "04 — And then, yesterday happened",
    heading: "And then, yesterday happened.",
    // Reunion photos, one per page, in this order. `label` is the small handwritten
    // heading on the page; `caption` is written under the photo. Remove a photo
    // by deleting its line; leave the list empty for a text-only ending.
    photos: [
      { label: "Yesterday", src: "https://drive.google.com/file/d/1I3DR-irDPi8pw1clCx65s9DeVriBpenG/view?usp=sharing", alt: "Group photo from the reunion", caption: "" },
      { label: "Yesterday", src: "https://drive.google.com/file/d/18t7T3OBuJ1Mqk46GB7nWX5hC03bFkigH/view?usp=sharing", alt: "Another group photo from the reunion", caption: "" },
      { label: "Both of us", src: "https://drive.google.com/file/d/1buUWdweuZlsU7b4dMjuv3vrZ_3_XRgOU/view?usp=sharing", alt: "Riki and Feri together at the reunion", caption: "" },
      { label: "Both of us", src: "https://drive.google.com/file/d/1buRxYj-mQUEZok1Suaxb5z4MiLUmwos8/view?usp=sharing", alt: "Riki and Feri together at the reunion, another photo", caption: "" },
    ],
    lines: [
      "From three old photos to a few new memories.",
      "I'm glad we finally got to catch up, Fer.",
      "Here's to old memories, new stories, and not waiting too long before the next one.",
      "May Allah bless the chapters ahead. Aamiin.",
    ],
    tagline: "Still rooting for you.",
    backLink: "Back to your letters",
  },

  music: {
    src: "", // e.g. "assets/music/song.mp3" or a Drive share link
    title: "", // e.g. "Instrumental — Artist name"
  },
};
