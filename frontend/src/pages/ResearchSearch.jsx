
import { useState } from "react";
import {
  Search,
  BookOpen,
  ExternalLink,
  Calendar,
  User,
  LoaderCircle,
} from "lucide-react";

const ResearchSearch = () => {
  const [query, setQuery] = useState("");
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const searchPapers = async (e) => {
    e.preventDefault();

    if (!query.trim()) return;

    try {
      setLoading(true);
      setError("");
      setSearched(true);

      const url = `https://api.crossref.org/works?query=${encodeURIComponent(
        query
      )}&rows=20&select=title,author,published,container-title,URL,DOI,type`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Unable to search research papers.");
      }

      const data = await response.json();
      setPapers(data.message.items || []);
    } catch (err) {
      setError(err.message);
      setPapers([]);
    } finally {
      setLoading(false);
    }
  };

  const getYear = (paper) => {
    return (
      paper.published?.["date-parts"]?.[0]?.[0] ||
      "Year unavailable"
    );
  };

  const getAuthors = (paper) => {
    return (
      paper.author
        ?.map((author) =>
          [author.given, author.family].filter(Boolean).join(" ")
        )
        .join(", ") || "Author information unavailable"
    );
  };

  return (
    <div className="page-content research-search-page">
      <div className="page-heading">
        <div>
          <h1>Research Paper Search</h1>
          <p>Discover academic papers, publications and research studies.</p>
        </div>
      </div>

      <form className="research-search-box" onSubmit={searchPapers}>
        <Search size={21} />
        <input
          type="text"
          placeholder="Search by research topic, title or author..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={loading || !query.trim()}>
          Search
        </button>
      </form>

      <div className="research-search-info">
        <BookOpen size={17} />
        <span>Search academic publications using Crossref.</span>
      </div>

      {error && <div className="reference-error">{error}</div>}

      {loading && (
        <div className="research-loading">
          <LoaderCircle size={25} className="research-spinner" />
          <p>Searching research papers...</p>
        </div>
      )}

      {!loading && searched && papers.length === 0 && !error && (
        <div className="reference-empty">
          <BookOpen size={35} />
          <h3>No papers found</h3>
          <p>Try another keyword or research topic.</p>
        </div>
      )}

      {!loading && papers.length > 0 && (
        <>
          <div className="research-results-heading">
            <div>
              <h2>Search Results</h2>
              <p>{papers.length} publications found</p>
            </div>
          </div>

          <div className="research-results-list">
            {papers.map((paper, index) => (
              <article
                className="research-result-card"
                key={paper.DOI || index}
              >
                <div className="research-result-icon">
                  <BookOpen size={21} />
                </div>

                <div className="research-result-content">
                  <h3>
                    {paper.title?.[0] || "Untitled publication"}
                  </h3>

                  <p className="research-authors">
                    <User size={14} />
                    {getAuthors(paper)}
                  </p>

                  <div className="research-publication-details">
                    {paper["container-title"]?.[0] && (
                      <span>
                        {paper["container-title"][0]}
                      </span>
                    )}

                    <span>
                      <Calendar size={13} />
                      {getYear(paper)}
                    </span>
                  </div>

                  {paper.DOI && (
                    <p className="research-doi">DOI: {paper.DOI}</p>
                  )}

                  <a
                    href={paper.URL}
                    target="_blank"
                    rel="noreferrer"
                    className="research-open-link"
                  >
                    View Publication <ExternalLink size={14} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {!searched && (
        <div className="research-search-empty">
          <div className="research-empty-icon">
            <Search size={30} />
          </div>
          <h2>Explore Research Publications</h2>
          <p>
            Search topics such as Artificial Intelligence, Machine Learning,
            Cloud Computing or Data Science.
          </p>
        </div>
      )}
    </div>
  );
};

export default ResearchSearch;
