import Link from "next/link";

export default function NotFound() {
  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <div className="container">
        <p className="eyebrow">404 / NOT FOUND</p>
        <p className="not-found__code">404</p>
        <h1 className="not-found__title" id="not-found-title">
          这一层膜，没有被沉积出来。
        </h1>
        <p className="not-found__desc">
          你访问的页面不存在，或对应膜系已不在标准库中。可以从膜系库与选型器重新开始，也可以回到首页。
        </p>
        <div className="not-found__actions">
          <Link className="btn btn-primary" href="/">
            返回首页
          </Link>
          <Link className="btn btn-secondary" href="/films">
            浏览膜系库
          </Link>
          <Link className="btn btn-secondary" href="/selector">
            打开选型器
          </Link>
        </div>
      </div>
    </section>
  );
}
