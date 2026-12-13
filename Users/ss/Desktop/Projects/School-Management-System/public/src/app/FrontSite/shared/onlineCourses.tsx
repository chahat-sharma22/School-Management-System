"use client"
import { useState } from "react"
import { ChevronRight, Heart, ShoppingCart } from "lucide-react"

interface Course {
  id: number
  title: string
  category: string
  image: string
  description: string
  lessons: number
  duration: string
  rating: number
  reviews: number
  price: number
  originalPrice?: number
  sales: number
  updated: string
}

const courses: Course[] = [
  {
    id: 1,
    title: "ENVIRONMENTAL SCIENCE COURSE",
    category: "Lifestyle course",
    image: "/environmental-science-course-with-earth-globe.jpg",
    description: "An Environmental Science course explores the nat...",
    lessons: 2,
    duration: "03:30:00 Hrs",
    rating: 3.5,
    reviews: 3,
    price: 76.5,
    originalPrice: 90.0,
    sales: 4,
    updated: "10/03/2025",
  },
  {
    id: 2,
    title: "Mathematics a Graphical Course",
    category: "UPGRADE SKILL",
    image: "/mathematics-graphical-course-with-diagrams.jpg",
    description: 'A "Mathematica a Graphic course" refer to learnin...',
    lessons: 2,
    duration: "04:30:00 Hrs",
    rating: 4,
    reviews: 1,
    price: 90.0,
    sales: 1,
    updated: "09/02/2025",
  },
  {
    id: 3,
    title: "Physics - Energy Course",
    category: "UPGRADE SKILL",
    image: "/physics-energy-course-with-diagrams.jpg",
    description: "This course is one of several courses designed for...",
    lessons: 2,
    duration: "04:30:00 Hrs",
    rating: 3.5,
    reviews: 3,
    price: 108.0,
    sales: 3,
    updated: "08/30/2025",
  },
  {
    id: 4,
    title: "COMMUNICATION SKILLS",
    category: "Personal Development",
    image: "/communication-skills-course-with-people-talking.jpg",
    description: "Learn how to communicate more effectively at wo...",
    lessons: 2,
    duration: "04:31:00 Hrs",
    rating: 3.5,
    reviews: 4,
    price: 85.5,
    originalPrice: 95.0,
    sales: 4,
    updated: "07/01/2025",
  },
  {
    id: 5,
    title: "The Life of Plants",
    category: "UPGRADE SKILL",
    image: "/life-of-plants-course-with-plant-lifecycle.jpg",
    description: "In this course, you will learn about the structura...",
    lessons: 2,
    duration: "05:00:10 Hrs",
    rating: 4,
    reviews: 3,
    price: 99.0,
    sales: 3,
    updated: "06/22/2025",
  },
  {
    id: 6,
    title: "Basic Drawing Skills course",
    category: "UPGRADE SKILL",
    image: "/basic-drawing-skills-course-with-shapes.jpg",
    description: "How to use light lines and basic shapes to lay an...",
    lessons: 2,
    duration: "04:31:00 Hrs",
    rating: 3.5,
    reviews: 2,
    price: 135.0,
    originalPrice: 160.0,
    sales: 4,
    updated: "05/02/2025",
  },
]

const categories = [
  { name: "UPGRADE SKILL", count: 13 },
  { name: "Lifestyle course", count: 5 },
  { name: "Personal Development", count: 3 },
  { name: "Network & Security Course", count: 1 },
  { name: "Health & Fitness Courses", count: 1 },
]

export default function OnlineCoursesPage() {
  const [view, setView] = useState<"card" | "list">("card")
  const [minPrice, setMinPrice] = useState("")
  const [maxPrice, setMaxPrice] = useState("")
  const [searchKeyword, setSearchKeyword] = useState("")

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex gap-6 p-6 max-w-7xl mx-auto">
        {/* Sidebar */}
        <div className="w-64 space-y-6">
          {/* Filter & Refine */}
          <div className="flex items-center justify-between">
            <button className="flex items-center gap-2 text-gray-700 font-medium hover:text-gray-900">
              <span>⚙️ Filter & Refine</span>
            </button>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">Reset</button>
          </div>

          {/* Category */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center justify-between">
              Category
              <ChevronRight size={18} className="text-gray-400" />
            </h3>
            <div className="space-y-3">
              {categories.map((cat) => (
                <label key={cat.name} className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700">{cat.name}</span>
                  <span className="text-sm text-gray-500 ml-auto">{cat.count}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Search By Course */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Search By Course</h3>
            <div className="relative">
              <input
                type="text"
                placeholder="Enter Keyword..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button className="absolute right-3 top-2.5">
                <ChevronRight size={18} className="text-gray-400" />
              </button>
            </div>
          </div>

          {/* Price Range */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Price Range</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="$"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-20 px-2 py-2 border border-gray-300 rounded text-sm focus:outline-none"
              />
              <span className="text-gray-400">-</span>
              <input
                type="number"
                placeholder="$"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-20 px-2 py-2 border border-gray-300 rounded text-sm focus:outline-none"
              />
              <button className="p-2">
                <ChevronRight size={18} className="text-gray-400" />
              </button>
            </div>
          </div>

          {/* Price Filter */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Price</h3>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
              <span className="text-sm text-gray-700">Paid</span>
              <span className="text-sm text-gray-500 ml-auto">23</span>
            </label>
          </div>

          {/* Sales */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Sales</h3>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
              <span className="text-sm text-gray-700">Low</span>
              <span className="text-sm text-gray-500 ml-auto">23</span>
            </label>
          </div>

          {/* Rating */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Rating</h3>
            <div className="space-y-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                <span className="text-sm text-gray-700">Show All Course</span>
                <span className="text-sm text-gray-500 ml-auto">23</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                <span className="text-sm text-yellow-500">★★★★★</span>
                <span className="text-sm text-gray-500 ml-auto">2</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                <span className="text-sm text-yellow-500">★★★★☆</span>
                <span className="text-sm text-gray-500 ml-auto">6</span>
              </label>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex gap-3">
              <button
                onClick={() => setView("card")}
                className={`px-4 py-2 rounded-lg font-medium text-sm ${
                  view === "card" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                📋 Card
              </button>
              <button
                onClick={() => setView("list")}
                className={`px-4 py-2 rounded-lg font-medium text-sm ${
                  view === "list" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                📝 List
              </button>
            </div>
            <div className="flex gap-2">
              <button className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                Best Seller
              </button>
              <button className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                Newest
              </button>
              <button className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                Best Rated
              </button>
              <button className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                Price ⬆️
              </button>
            </div>
          </div>

          {/* Courses Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <div
                key={course.id}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden"
              >
                <div className="h-48 overflow-hidden bg-gray-200">
                  <img
                    src="App-logo2.png"
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Course Info */}
                <div className="p-4">
                  <h3 className="font-bold text-sm text-gray-900 mb-2 line-clamp-2">{course.title}</h3>
                  <p className="text-xs text-gray-600 mb-3 line-clamp-2">{course.description}</p>

                  {/* Meta Info */}
                  <div className="flex items-center gap-4 text-xs text-gray-600 mb-3">
                    <span>Category {course.category}</span>
                    <span>Last Updated {course.updated}</span>
                  </div>

                  {/* Lessons & Duration */}
                  <div className="flex items-center gap-4 text-xs text-gray-700 mb-3">
                    <span>◉ {course.lessons} Lesson</span>
                    <span>🕐 {course.duration}</span>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex text-yellow-400">
                      {"★".repeat(Math.floor(course.rating))}
                      {course.rating % 1 !== 0 && "☆"}
                    </div>
                    <span className="text-xs text-gray-600">({course.reviews} Rating)</span>
                    <span className="text-xs text-gray-600 ml-auto">{course.sales} Sales</span>
                  </div>

                  {/* Price */}
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-lg font-bold text-gray-900">${course.price.toFixed(2)}</span>
                    {course.originalPrice && (
                      <span className="text-sm text-gray-500 line-through">${course.originalPrice.toFixed(2)}</span>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium text-sm hover:bg-blue-700 flex items-center justify-center gap-2">
                      <ShoppingCart size={16} />
                      Add To Cart
                    </button>
                    <button className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200">
                      <Heart size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
