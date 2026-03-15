import { Book } from "../models/Book.js";
import { BorrowRecord } from "../models/BorrowRecord.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import { calculateFine } from "../utils/fineCalculator.js";

export const borrowBook = asyncHandler(async (req, res) => {
  const { bookId, days = 14 } = req.body;

  const existingOpenRecord = await BorrowRecord.findOne({
    userId: req.user._id,
    bookId,
    status: { $in: ["borrowed", "overdue"] }
  });

  if (existingOpenRecord) {
    throw new ApiError(409, "This book is already borrowed by the current student.");
  }

  const book = await Book.findById(bookId);
  if (!book) {
    throw new ApiError(404, "Book not found.");
  }

  if (book.availableCopies < 1) {
    throw new ApiError(409, "No copies are currently available.");
  }

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + Number(days));

  const record = await BorrowRecord.create({
    userId: req.user._id,
    bookId,
    dueDate,
    status: "borrowed"
  });

  book.availableCopies -= 1;
  await book.save();

  return apiResponse(res, 201, "Book borrowed successfully.", record);
});

export const returnBook = asyncHandler(async (req, res) => {
  const { recordId } = req.body;
  const record = await BorrowRecord.findById(recordId).populate("bookId");

  if (!record) {
    throw new ApiError(404, "Borrow record not found.");
  }

  if (String(record.userId) !== String(req.user._id) && req.user.role !== "admin") {
    throw new ApiError(403, "You cannot return this book.");
  }

  if (record.status === "returned") {
    throw new ApiError(409, "Book has already been returned.");
  }

  const returnDate = new Date();
  const { overdueDays, fineAmount } = calculateFine(record.dueDate, returnDate);

  record.returnDate = returnDate;
  record.status = "returned";
  await record.save();

  await Book.findByIdAndUpdate(record.bookId._id, {
    $inc: { availableCopies: 1 }
  });

  return apiResponse(res, 200, "Book returned successfully.", {
    record,
    overdueDays,
    fineAmount
  });
});
