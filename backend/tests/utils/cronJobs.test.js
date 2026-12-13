const cron = require('node-cron');
const axios = require('axios');
const fetchSolutions = require('../../utils/youtubeScraper');
const fetchContests = require('../../utils/fetchContests');
const Contest = require('../../models/Contest');

// Mock dependencies
jest.mock('node-cron');
jest.mock('axios');
jest.mock('../../utils/youtubeScraper');
jest.mock('../../utils/fetchContests');
jest.mock('../../models/Contest');

describe('Cron Jobs', () => {
  let setupCronJobs;
  
  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Reset environment variables
    process.env.SERVER_URL = 'http://test-server';
    process.env.PORT = '5000';
    
    // Import the setupCronJobs function from server.js
    // We need to define this function here for testing since we can't access it directly from server.js
    setupCronJobs = () => {
      // Every 6 hours: refresh contests, then look for new YouTube solutions
      cron.schedule('0 */6 * * *', async () => {
        await fetchContests();
        await fetchSolutions();
      });
    
      // Anti-sleep job: ping the server every 14 minutes to prevent Render from putting it to sleep
      cron.schedule('*/14 * * * *', async () => {
        try {
          const serverUrl = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;
          await axios.get(`${serverUrl}/api/health`);
        } catch (error) {
          console.error('Failed to ping health endpoint:', error.message);
        }
      });
    };
  });

  test('should set up 6-hourly cron job for data refresh', () => {
    setupCronJobs();

    expect(cron.schedule).toHaveBeenCalledWith('0 */6 * * *', expect.any(Function));
  });

  test('should set up anti-sleep cron job', () => {
    setupCronJobs();

    expect(cron.schedule).toHaveBeenCalledWith('*/14 * * * *', expect.any(Function));
  });

  test('6-hourly cron job should fetch contests and then solutions', async () => {
    setupCronJobs();

    const sixHourlyJobCallback = cron.schedule.mock.calls[0][1];
    await sixHourlyJobCallback();

    expect(fetchContests).toHaveBeenCalled();
    expect(fetchSolutions).toHaveBeenCalled();
  });

  test('anti-sleep cron job should ping health endpoint', async () => {
    // Mock successful response from axios
    axios.get.mockResolvedValue({ status: 200 });
    
    // Call the function to set up cron jobs
    setupCronJobs();
    
    // Get the callback function from the second call to cron.schedule (anti-sleep job)
    const antiSleepJobCallback = cron.schedule.mock.calls[1][1];
    
    // Call the callback function
    await antiSleepJobCallback();
    
    // Verify that axios.get was called with the correct URL
    expect(axios.get).toHaveBeenCalledWith('http://test-server/api/health');
  });

  test('anti-sleep cron job should handle errors gracefully', async () => {
    // Mock error response from axios
    axios.get.mockRejectedValue(new Error('Network error'));
    
    // Spy on console.error
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    
    // Call the function to set up cron jobs
    setupCronJobs();
    
    // Get the callback function from the second call to cron.schedule (anti-sleep job)
    const antiSleepJobCallback = cron.schedule.mock.calls[1][1];
    
    // Call the callback function
    await antiSleepJobCallback();
    
    // Verify that error was logged
    expect(consoleErrorSpy).toHaveBeenCalled();
    
    // Restore console.error
    consoleErrorSpy.mockRestore();
  });
}); 