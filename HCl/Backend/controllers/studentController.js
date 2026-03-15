import { BorrowRecord } from "../models/BorrowRecord.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import { calculateFine } from "../utils/fineCalculator.js";

const mapBorrowData = (record) => {
  const now = new Date();
  const isOpen = record.status === "borrowed" || record.status === "overdue";
  const { overdueDays, fineAmount } = calculateFine(record.dueDate, isOpen ? now : record.returnDate);

  return {
    id: record._id,
    status:
      isOpen && overdueDays > 0
        ? "overdue"
        : record.status,
    borrowDate: record.borrowDate,
    dueDate: record.dueDate,
    returnDate: record.returnDate,
    overdueDays,
    fineAmount,
    book: record.bookId
  };
};

export const getBorrowedBooks = asyncHandler(async (req, res) => {
  const records = await BorrowRecord.find({ userId: req.user._id })
    .populate("bookId")
    .sort({ createdAt: -1 });

  return apiResponse(
    res,
    200,
    "Borrowed books fetched successfully.",
    records.map(mapBorrowData)
  );
});

export const getDueBooks = asyncHandler(async (req, res) => {
  const records = await BorrowRecord.find({
    userId: req.user._id,
    status: { $in: ["borrowed", "overdue"] }
  })
    .populate("bookId")
    .sort({ dueDate: 1 });

  return apiResponse(
    res,
    200,
    "Due books fetched successfully.",
    records.map(mapBorrowData)
  );
});
