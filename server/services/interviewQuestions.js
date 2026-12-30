// Versioned, original practice questions. The server chooses and snapshots a set.
const q=(id,topic,prompt,concepts,modelAnswer)=>({id,topic,prompt,concepts,modelAnswer});
const common=[
 q('api','REST APIs','How would you design a secure API endpoint for creating a resource?',[['validation','validate'],['authentication','authorization','jwt'],['status code','201','400','401'],['error handling','error response','try catch']], 'Validate and authorize the request, persist using the server-side identity, return 201 on success, and handle validation and server errors consistently.'),
 q('debug','Debugging','A feature works locally but fails after deployment. How would you investigate?',[['logs','logging'],['environment variables','configuration','env'],['network','request','http'],['reproduce','test','health check']], 'Reproduce the issue, inspect browser and server logs, verify environment settings and network requests, then test a minimal fix and monitor the deployment.'),
 q('git','Git','How would you safely contribute a feature to a shared Git repository?',[['branch','feature branch'],['commit','commits'],['pull request','code review'],['test','ci','merge conflict']], 'Create a feature branch, commit focused changes, run tests, open a pull request for review, and resolve conflicts before merging.'),
 q('complexity','Algorithms','Explain time and space complexity using an example of finding a value in a collection.',[['time complexity','big o','o(n)','o(log n)'],['space complexity','memory'],['linear search','binary search','hash map'],['sorted','tradeoff','trade-off','example']], 'Linear search is O(n) time and O(1) auxiliary space. Binary search on sorted data is O(log n); a hash map can offer average O(1) lookup at a memory cost.'),
 q('testing','Testing','How would you test a feature that accepts user input and writes to a database?',[['unit test','unit tests'],['integration test','integration tests'],['invalid','edge case','validation'],['test database','mock','isolation','rollback']], 'Test validation and business logic in isolation, integrate against a temporary database, verify invalid and duplicate requests, and check persistent state without touching production data.')
];
const front=[
 q('react','React','How do you manage state and asynchronous API requests in React?',[['useState','state'],['useEffect','effect'],['loading','pending'],['error','cleanup','abort']], 'Keep local state with hooks, fetch in an effect or data layer, handle loading and errors, and cancel stale requests during cleanup.'),
 q('ui','Responsive UI','How would you make a product grid usable on desktop and mobile?',[['grid','flexbox'],['breakpoint','media query','responsive'],['accessibility','keyboard','semantic'],['performance','lazy load','image']], 'Use flexible grids and responsive breakpoints, semantic interactive controls, keyboard access, and optimized images.'),
 q('render','Performance','What causes unnecessary React rendering, and how would you investigate it?',[['state','props'],['profiler','performance'],['memo','useMemo','useCallback'],['measure','benchmark','dependency']], 'Measure with the profiler, isolate state, keep stable props where helpful, and use memoization only when profiling supports it.')
];
const backend=[
 q('sql','PostgreSQL','How would you make concurrent checkout requests safe in a relational database?',[['transaction','atomic'],['lock','row lock','for update'],['constraint','unique','check'],['rollback','retry','isolation']], 'Use transactions with appropriate row locks or conditional updates, enforce constraints, and retry or roll back conflicting operations.'),
 q('jwt','Authentication','Explain how access and refresh tokens work in a web application.',[['access token','short lived'],['refresh token','rotation'],['httpOnly','cookie'],['expiration','expiry','revoke','revocation']], 'Use short-lived access tokens, rotate refresh tokens in secure HTTP-only cookies, validate expiry and signatures, and revoke refresh sessions on logout.'),
 q('scale','System design','How would you scale a read-heavy web API as traffic grows?',[['cache','caching','redis'],['load balancer','horizontal scaling'],['index','indexing','replica'],['monitor','latency','metrics']], 'Measure bottlenecks, index database queries, cache suitable reads, add stateless instances behind a load balancer, and monitor latency and errors.')
];
function selectQuestions(role) {
 const name=String(role).toLowerCase();
 const chosen=name.includes('frontend') ? [...front,common[0],common[1]] : name.includes('backend') ? [...backend,common[0],common[4]] : name.includes('full-stack') || name.includes('full stack') ? [front[0],backend[0],backend[1],common[0],common[1]] : common;
 return chosen.map(question=>structuredClone(question));
}
module.exports={selectQuestions};
