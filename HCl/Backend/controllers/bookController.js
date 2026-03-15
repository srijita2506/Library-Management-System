import { Book } from "../models/Book.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";

export const getBooks = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const search = req.query.search?.trim();
  const skip = (page - 1) * limit;

  const filter = search
    ? {
        $or: [
          { title: { $regex: search, $options: "i" } },
          { author: { $regex: search, $options: "i" } }
        ]
      }
    : {};

  const [books, total] = await Promise.all([
    Book.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Book.countDocuments(filter)
  ]);

  return apiResponse(res, 200, "Books fetched successfully.", {
    items: books,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

export const getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);

  if (!book) {
    throw new ApiError(404, "Book not found.");
  }

  return apiResponse(res, 200, "Book fetched successfully.", book);
});

export const createBook = asyncHandler(async (req, res) => {
  const payload = req.body;
  if (payload.availableCopies > payload.totalCopies) {
    throw new ApiError(422, "Available copies cannot exceed total copies.");
  }

  const book = await Book.create(payload);
  return apiResponse(res, 201, "Book created successfully.", book);
});

export const updateBook = asyncHandler(async (req, res) => {
  const payload = req.body;
  if (payload.availableCopies > payload.totalCopies) {
    throw new ApiError(422, "Available copies cannot exceed total copies.");
  }

  const book = await Book.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true
  });

  if (!book) {
    throw new ApiError(404, "Book not found.");
  }

  return apiResponse(res, 200, "Book updated successfully.", book);
});

export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findByIdAndDelete(req.params.id);

  if (!book) {
    throw new ApiError(404, "Book not found.");
  }

  return apiResponse(res, 200, "Book deleted successfully.", book);
});
