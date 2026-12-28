import {
  calculateAverage,
  calculateMonthlyStats,
  calculateDayOfWeekStats,
  calculateTimeOfDayStats,
  calculateEmotionDistribution,
  calculateStudentStats,
} from "./statsCalculator";

describe("statsCalculator Aggregation Functions", () => {
  // Timezone-independent fixture: construct dates from local components so
  // calculateDayOfWeekStats (which groups by local date.getDay()) sees the
  // same weekday on every runner. The previous UTC-anchored strings
  // ("2025-05-23T15:00:00.000Z" etc.) made the saturday/friday grouping
  // hold only in UTC+9; on the UTC woodpecker runner the 15:00Z 05-23 record fell
  // back to friday and the test failed (pipeline 71: expected 3, got 3.5).
  const testDate = new Date(2025, 4, 23, 10, 0, 0);
  const testEmotions = [
    { date: testDate, emotion: 3, student: 0, hour: 10 },
    {
      date: new Date(2025, 4, 24, 15, 0, 0),
      emotion: 4,
      student: 0,
      hour: 15,
    },
    {
      date: new Date(2025, 4, 24, 10, 0, 0),
      emotion: 2,
      student: 1,
      hour: 10,
    },
    {
      date: new Date(2025, 4, 25, 20, 0, 0),
      emotion: 5,
      student: 1,
      hour: 20,
    },
  ];

  describe("calculateAverage", () => {
    test("空の配列の場合は0を返す", () => {
      expect(calculateAverage([])).toBe(0);
    });

    test("平均値を正しく計算する", () => {
      expect(calculateAverage([3, 4, 2, 5])).toBe(3.5);
    });

    test("小数点以下1桁に丸める", () => {
      expect(calculateAverage([1, 2])).toBe(1.5);
    });
  });

  describe("calculateMonthlyStats", () => {
    test("月別統計を正しく計算する", () => {
      const result = calculateMonthlyStats(testEmotions);
      expect(result).toHaveLength(1);
      expect(result[0]?.month).toBe("2025-05");
      expect(result[0]?.avgEmotion).toBe(3.5);
      expect(result[0]?.count).toBe(4);
    });

    test("空の配列を処理する", () => {
      const result = calculateMonthlyStats([]);
      expect(result).toEqual([]);
    });

    test("複数月のデータをグループ化する", () => {
      const multiMonthData = [
        ...testEmotions,
        {
          date: new Date("2025-06-01T10:00:00.000Z"),
          emotion: 3,
          student: 0,
          hour: 10,
        },
      ];
      const result = calculateMonthlyStats(multiMonthData);
      expect(result).toHaveLength(2);
      expect(result[0]?.month).toBe("2025-05");
      expect(result[1]?.month).toBe("2025-06");
    });
  });

  describe("calculateDayOfWeekStats", () => {
    test("曜日別統計を正しく計算する", () => {
      const result = calculateDayOfWeekStats(testEmotions);
      expect(result).toHaveLength(7);

      // 2025-05-23 10:00 (local) は金曜日 (emotion: 3)
      // 2025-05-24 15:00 (local) は土曜日 (emotion: 4)
      // 2025-05-24 10:00 (local) は土曜日 (emotion: 2)
      // 2025-05-25 20:00 (local) は日曜日 (emotion: 5)
      const friday = result.find((s) => s.day === "金");
      const saturday = result.find((s) => s.day === "土");
      const sunday = result.find((s) => s.day === "日");

      expect(friday?.avgEmotion).toBe(3); // Only emotion: 3
      expect(friday?.count).toBe(1);
      expect(saturday?.avgEmotion).toBe(3); // (4 + 2) / 2 = 3
      expect(saturday?.count).toBe(2);
      expect(sunday?.avgEmotion).toBe(5); // Only emotion: 5
      expect(sunday?.count).toBe(1);
    });

    test("空の配列を処理する", () => {
      const result = calculateDayOfWeekStats([]);
      expect(result).toHaveLength(7);
      result.forEach((day) => {
        expect(day.avgEmotion).toBe(0);
        expect(day.count).toBe(0);
      });
    });
  });

  describe("calculateTimeOfDayStats", () => {
    test("時間帯別統計を正しく計算する", () => {
      const result = calculateTimeOfDayStats(testEmotions);
      expect(result.morning).toBe(2.5); // 3 + 2 / 2
      expect(result.afternoon).toBe(4); // 4
      expect(result.evening).toBe(5); // 5
    });

    test("空の配列を処理する", () => {
      const result = calculateTimeOfDayStats([]);
      expect(result.morning).toBe(0);
      expect(result.afternoon).toBe(0);
      expect(result.evening).toBe(0);
    });
  });

  describe("calculateEmotionDistribution", () => {
    test("感情分布を正しく計算する", () => {
      const result = calculateEmotionDistribution(testEmotions);
      expect(result).toEqual([0, 1, 1, 1, 1]); // 2, 3, 4, 5が各1回
    });

    test("境界値の感情を正しく分類する", () => {
      const boundaryEmotions = [
        { date: testDate, emotion: 0.5 },
        { date: testDate, emotion: 1.0 },
        { date: testDate, emotion: 1.4 },
        { date: testDate, emotion: 5.0 },
        { date: testDate, emotion: 5.9 },
      ];
      const result = calculateEmotionDistribution(boundaryEmotions);
      expect(result[0]).toBe(3); // 0.5, 1.0, 1.4 → index 0
      expect(result[4]).toBe(2); // 5.0, 5.9 → index 4
    });

    test("空の配列を処理する", () => {
      const result = calculateEmotionDistribution([]);
      expect(result).toEqual([0, 0, 0, 0, 0]);
    });
  });

  describe("calculateStudentStats", () => {
    test("学生別統計を正しく計算する", () => {
      const result = calculateStudentStats(testEmotions);
      expect(result).toHaveLength(2);

      const student0 = result.find((s) => s.student === "学生1");
      const student1 = result.find((s) => s.student === "学生2");

      expect(student0?.avgEmotion).toBe(3.5);
      expect(student0?.recordCount).toBe(2);
      expect(student1?.avgEmotion).toBe(3.5);
      expect(student1?.recordCount).toBe(2);
    });

    test("空の配列を処理する", () => {
      const result = calculateStudentStats([]);
      expect(result).toEqual([]);
    });

    test("学生IDがundefinedの場合はデフォルト値を使用する", () => {
      const noStudentData = [
        { date: testDate, emotion: 3 },
        { date: testDate, emotion: 4 },
      ];
      const result = calculateStudentStats(noStudentData);
      expect(result).toHaveLength(1);
      expect(result[0]?.student).toBe("学生1"); // student 0 becomes 学生1
    });
  });
});
