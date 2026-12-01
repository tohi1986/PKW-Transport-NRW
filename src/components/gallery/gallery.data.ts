
export type GalleryPhoto = {
  id: string;
  src: string;
  altKey: string;
};

// Glavna, stilizirana fotografija
export const featuredPhoto: GalleryPhoto = {
  id: "featured",
  src: "/images/gallery/featured-red-sedan.png",
  altKey: "featured",
};

// Dodatne fotografije koje se nasumično prikazuju u gridu
const additionalPhotoIds = [
  "IMG-20261201-WA0002",
  "IMG-20261201-WA0003",
  "IMG-20261201-WA0004",
  "IMG-20261201-WA0005",
  "IMG-20261201-WA0006",
  "IMG-20261201-WA0007",
  "IMG-20261201-WA0008",
  "IMG-20261201-WA0009",
  "IMG-20261201-WA0010",
  "IMG-20261201-WA0011",
  "IMG-20261201-WA0012",
  "IMG-20261201-WA0013",
  "IMG-20261201-WA0014",
  "IMG-20261201-WA0015",
  "IMG-20261201-WA0016",
  "IMG-20261201-WA0017",
  "IMG-20261201-WA0018",
  "IMG-20261201-WA0019",
  "IMG-20261201-WA0020",
  "IMG-20261201-WA0021",
  "IMG-20261201-WA0022",
  "IMG-20261201-WA0023",
  "IMG-20261201-WA0024",
  "IMG-20261201-WA0025",
  "IMG-20261201-WA0026",
  "IMG-20261201-WA0027",
  "IMG-20261201-WA0028",
  "IMG-20261201-WA0029",
];

// Originalne fotografije transporta i dodatne slike
export const galleryPhotos: GalleryPhoto[] = [
  {
    id: "5559",
    src: "/images/gallery/5559.jpg",
    altKey: "photo1",
  },
  {
    id: "5560",
    src: "/images/gallery/5560.jpg",
    altKey: "photo2",
  },
  {
    id: "5561",
    src: "/images/gallery/5561.jpg",
    altKey: "photo3",
  },
  {
    id: "5562",
    src: "/images/gallery/5562.jpg",
    altKey: "photo4",
  },
  {
    id: "5564",
    src: "/images/gallery/5564.jpg",
    altKey: "photo5",
  },
  {
    id: "5565",
    src: "/images/gallery/5565.jpg",
    altKey: "photo6",
  },
  {
    id: "5566",
    src: "/images/gallery/5566.jpg",
    altKey: "photo7",
  },
  {
    id: "5569",
    src: "/images/gallery/5569.jpg",
    altKey: "photo8",
  },
  {
    id: "5572",
    src: "/images/gallery/5572.jpg",
    altKey: "photo9",
  },
  {
    id: "5574",
    src: "/images/gallery/5574.jpg",
    altKey: "photo10",
  },
  {
    id: "5597",
    src: "/images/gallery/5597.jpg",
    altKey: "photo11",
  },
  ...additionalPhotoIds.map((id) => ({
    id,
    src: `/images/gallery/${id}.jpg`,
    altKey: "additional",
  })),
];
