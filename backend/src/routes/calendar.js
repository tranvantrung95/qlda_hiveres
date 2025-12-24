/**
 * Calendar Events API Routes
 */

const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ============== GET all events ==============
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, type, projectId } = req.query;
    
    let query = `
      SELECT 
        e.*,
        p.name as projectName,
        t.title as taskTitle,
        u.firstName + ' ' + u.lastName as createdByName
      FROM CalendarEvents e
      LEFT JOIN Projects p ON e.projectId = p.id
      LEFT JOIN Tasks t ON e.taskId = t.id
      LEFT JOIN Users u ON e.createdBy = u.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (startDate) {
      query += ` AND e.endDate >= @startDate`;
      params.push({ name: 'startDate', value: startDate });
    }
    
    if (endDate) {
      query += ` AND e.startDate <= @endDate`;
      params.push({ name: 'endDate', value: endDate });
    }
    
    if (type && type !== 'all') {
      query += ` AND e.type = @type`;
      params.push({ name: 'type', value: type });
    }
    
    if (projectId) {
      query += ` AND e.projectId = @projectId`;
      params.push({ name: 'projectId', value: projectId });
    }
    
    query += ` ORDER BY e.startDate ASC`;
    
    const result = await db.query(query, params);
    
    // Get participants for each event
    const events = await Promise.all(result.recordset.map(async (event) => {
      const participantsQuery = `
        SELECT 
          ep.userId,
          ep.status,
          u.firstName,
          u.lastName,
          u.avatar
        FROM EventParticipants ep
        JOIN Users u ON ep.userId = u.id
        WHERE ep.eventId = @eventId
      `;
      const participantsResult = await db.query(participantsQuery, [
        { name: 'eventId', value: event.id }
      ]);
      
      return {
        ...event,
        start: event.startDate,
        end: event.endDate,
        participants: participantsResult.recordset.map(p => p.userId),
        participantsDetails: participantsResult.recordset
      };
    }));
    
    res.json(events);
  } catch (error) {
    console.error('Error getting calendar events:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách sự kiện' });
  }
});

// ============== GET single event ==============
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        e.*,
        p.name as projectName,
        t.title as taskTitle,
        u.firstName + ' ' + u.lastName as createdByName
      FROM CalendarEvents e
      LEFT JOIN Projects p ON e.projectId = p.id
      LEFT JOIN Tasks t ON e.taskId = t.id
      LEFT JOIN Users u ON e.createdBy = u.id
      WHERE e.id = @id
    `;
    
    const result = await db.query(query, [{ name: 'id', value: id }]);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy sự kiện' });
    }
    
    const event = result.recordset[0];
    
    // Get participants
    const participantsQuery = `
      SELECT 
        ep.userId,
        ep.status,
        u.firstName,
        u.lastName,
        u.avatar
      FROM EventParticipants ep
      JOIN Users u ON ep.userId = u.id
      WHERE ep.eventId = @eventId
    `;
    const participantsResult = await db.query(participantsQuery, [
      { name: 'eventId', value: id }
    ]);
    
    res.json({
      ...event,
      start: event.startDate,
      end: event.endDate,
      participants: participantsResult.recordset.map(p => p.userId),
      participantsDetails: participantsResult.recordset
    });
  } catch (error) {
    console.error('Error getting calendar event:', error);
    res.status(500).json({ error: 'Lỗi khi lấy thông tin sự kiện' });
  }
});

// ============== CREATE event ==============
router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      type,
      startDate,
      endDate,
      color,
      isAllDay,
      location,
      projectId,
      taskId,
      recurrence,
      reminder,
      participants,
      createdBy
    } = req.body;
    
    if (!title || !type || !startDate || !endDate) {
      return res.status(400).json({ error: 'Thiếu thông tin bắt buộc' });
    }
    
    // Generate ID
    const eventId = `evt_${Date.now()}`;
    
    const query = `
      INSERT INTO CalendarEvents (
        id, title, description, type, startDate, endDate, 
        color, isAllDay, location, projectId, taskId, 
        recurrence, reminder, createdBy
      )
      OUTPUT INSERTED.*
      VALUES (
        @id, @title, @description, @type, @startDate, @endDate,
        @color, @isAllDay, @location, @projectId, @taskId,
        @recurrence, @reminder, @createdBy
      )
    `;
    
    const result = await db.query(query, [
      { name: 'id', value: eventId },
      { name: 'title', value: title },
      { name: 'description', value: description || null },
      { name: 'type', value: type },
      { name: 'startDate', value: new Date(startDate) },
      { name: 'endDate', value: new Date(endDate) },
      { name: 'color', value: color || '#8b5cf6' },
      { name: 'isAllDay', value: isAllDay || false },
      { name: 'location', value: location || null },
      { name: 'projectId', value: projectId || null },
      { name: 'taskId', value: taskId || null },
      { name: 'recurrence', value: recurrence || 'none' },
      { name: 'reminder', value: reminder || 15 },
      { name: 'createdBy', value: createdBy || null }
    ]);
    
    const newEvent = result.recordset[0];
    
    // Add participants
    if (participants && participants.length > 0) {
      for (const userId of participants) {
        await db.query(`
          INSERT INTO EventParticipants (eventId, userId, status)
          VALUES (@eventId, @userId, 'pending')
        `, [
          { name: 'eventId', value: eventId },
          { name: 'userId', value: userId }
        ]);
      }
    }
    
    res.status(201).json({
      ...newEvent,
      start: newEvent.startDate,
      end: newEvent.endDate,
      participants: participants || []
    });
  } catch (error) {
    console.error('Error creating calendar event:', error);
    res.status(500).json({ error: 'Lỗi khi tạo sự kiện' });
  }
});

// ============== UPDATE event ==============
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      type,
      startDate,
      endDate,
      color,
      isAllDay,
      location,
      projectId,
      taskId,
      recurrence,
      reminder,
      participants
    } = req.body;
    
    const query = `
      UPDATE CalendarEvents
      SET 
        title = @title,
        description = @description,
        type = @type,
        startDate = @startDate,
        endDate = @endDate,
        color = @color,
        isAllDay = @isAllDay,
        location = @location,
        projectId = @projectId,
        taskId = @taskId,
        recurrence = @recurrence,
        reminder = @reminder,
        updatedAt = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @id
    `;
    
    const result = await db.query(query, [
      { name: 'id', value: id },
      { name: 'title', value: title },
      { name: 'description', value: description || null },
      { name: 'type', value: type },
      { name: 'startDate', value: new Date(startDate) },
      { name: 'endDate', value: new Date(endDate) },
      { name: 'color', value: color || '#8b5cf6' },
      { name: 'isAllDay', value: isAllDay || false },
      { name: 'location', value: location || null },
      { name: 'projectId', value: projectId || null },
      { name: 'taskId', value: taskId || null },
      { name: 'recurrence', value: recurrence || 'none' },
      { name: 'reminder', value: reminder || 15 }
    ]);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy sự kiện' });
    }
    
    const updatedEvent = result.recordset[0];
    
    // Update participants
    if (participants !== undefined) {
      // Remove old participants
      await db.query(`DELETE FROM EventParticipants WHERE eventId = @eventId`, [
        { name: 'eventId', value: id }
      ]);
      
      // Add new participants
      if (participants && participants.length > 0) {
        for (const userId of participants) {
          await db.query(`
            INSERT INTO EventParticipants (eventId, userId, status)
            VALUES (@eventId, @userId, 'pending')
          `, [
            { name: 'eventId', value: id },
            { name: 'userId', value: userId }
          ]);
        }
      }
    }
    
    res.json({
      ...updatedEvent,
      start: updatedEvent.startDate,
      end: updatedEvent.endDate,
      participants: participants || []
    });
  } catch (error) {
    console.error('Error updating calendar event:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật sự kiện' });
  }
});

// ============== DELETE event ==============
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete participants first (cascade should handle this, but being explicit)
    await db.query(`DELETE FROM EventParticipants WHERE eventId = @eventId`, [
      { name: 'eventId', value: id }
    ]);
    
    const result = await db.query(`
      DELETE FROM CalendarEvents
      OUTPUT DELETED.*
      WHERE id = @id
    `, [{ name: 'id', value: id }]);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy sự kiện' });
    }
    
    res.json({ message: 'Đã xóa sự kiện thành công', deletedEvent: result.recordset[0] });
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    res.status(500).json({ error: 'Lỗi khi xóa sự kiện' });
  }
});

// ============== GET events by month ==============
router.get('/month/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);
    
    const query = `
      SELECT 
        e.*,
        p.name as projectName,
        t.title as taskTitle
      FROM CalendarEvents e
      LEFT JOIN Projects p ON e.projectId = p.id
      LEFT JOIN Tasks t ON e.taskId = t.id
      WHERE e.startDate <= @endOfMonth AND e.endDate >= @startOfMonth
      ORDER BY e.startDate ASC
    `;
    
    const result = await db.query(query, [
      { name: 'startOfMonth', value: startOfMonth },
      { name: 'endOfMonth', value: endOfMonth }
    ]);
    
    res.json(result.recordset.map(e => ({
      ...e,
      start: e.startDate,
      end: e.endDate
    })));
  } catch (error) {
    console.error('Error getting events by month:', error);
    res.status(500).json({ error: 'Lỗi khi lấy sự kiện theo tháng' });
  }
});

// ============== GET event statistics ==============
router.get('/stats/summary', async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    
    const query = `
      SELECT 
        type,
        COUNT(*) as count
      FROM CalendarEvents
      WHERE startDate >= @startOfMonth AND startDate <= @endOfMonth
      GROUP BY type
    `;
    
    const result = await db.query(query, [
      { name: 'startOfMonth', value: startOfMonth },
      { name: 'endOfMonth', value: endOfMonth }
    ]);
    
    const stats = {
      total: 0,
      meetings: 0,
      deadlines: 0,
      reminders: 0,
      events: 0,
      tasks: 0
    };
    
    result.recordset.forEach(row => {
      stats.total += row.count;
      switch (row.type) {
        case 'meeting': stats.meetings = row.count; break;
        case 'deadline': stats.deadlines = row.count; break;
        case 'reminder': stats.reminders = row.count; break;
        case 'event': stats.events = row.count; break;
        case 'task': stats.tasks = row.count; break;
      }
    });
    
    res.json(stats);
  } catch (error) {
    console.error('Error getting event statistics:', error);
    res.status(500).json({ error: 'Lỗi khi lấy thống kê sự kiện' });
  }
});

module.exports = router;
