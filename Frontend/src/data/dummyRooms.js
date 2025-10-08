import room5A from "../assets/5A.jpg";
import room5B from "../assets/5B.jpg";
import room7A from "../assets/7A.jpg";
import room7B from "../assets/7B.jpg";
import room7C from "../assets/7C.jpg";

const rooms = [
  {
    id: 1,
    name: "Room 5A",
    capacity: 25,
    sittingStyle: "Formal",
    hasPresentation: true,
    image: room5A,
    description: "Spacious room with modern formal seating and projector.",
  },
  {
    id: 2,
    name: "Room 5B",
    capacity: 3,
    sittingStyle: "Casual",
    hasPresentation: false,
    image: room5B,
    description: "Casual style room suitable for team discussions.",
  },
  {
    id: 3,
    name: "Room 7A",
    capacity: 30,
    sittingStyle: "Formal",
    hasPresentation: true,
    image: room7A,
    description: "Modern formal with large table and projector system.",
  },
  {
    id: 4,
    name: "Room 7B",
    capacity: 8,
    sittingStyle: "Formal",
    hasPresentation: true,
    image: room7B,
    description: "Small meeting room with flexible seating for small teams.",
  },
  {
    id: 5,
    name: "Room 7C",
    capacity: 4,
    sittingStyle: "Cozy",
    hasPresentation: false,
    image: room7C,
    description: "Cozy meeting room with flexible seating for small teams.",
  },
];

export default rooms;
